"""Build a clean commit and optionally publish that verified tree to studio-preview."""

import argparse
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time


ROOT = Path("/Volumes/Data/Projects/life")
STATE = ROOT / "studio-ops/state"
NODE = Path(os.environ.get("LIFE_NODE_BIN", ROOT / "studio-phase-a/tools/node-v26.0.0-darwin-arm64/bin"))
ALIAS = "https://studio-preview.life-5wz.pages.dev"


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def save(path, data):
    temporary = path.with_suffix(".pending")
    temporary.write_text(json.dumps(data, indent=2) + "\n")
    temporary.replace(path)


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args], text=True).strip()


def clean_commit(repo):
    if git(repo, "status", "--porcelain", "--untracked-files=normal"):
        raise RuntimeError("Commit or preserve work before running the preview gate.")
    return git(repo, "rev-parse", "HEAD")


def run_logged(command, cwd, path):
    with path.open("a") as log:
        subprocess.run(command, cwd=cwd, stdout=log, stderr=subprocess.STDOUT, check=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def manifest(out):
    files = {}
    for path in sorted(out.rglob("*")):
        if path.is_symlink():
            raise RuntimeError(f"Unexpected link in output: {path}")
        if path.is_file():
            files[path.relative_to(out).as_posix()] = digest(path.read_bytes())
    return files


def check_host(base, files):
    routes = {"build.json": "/build.json", "index.html": "/", "intake/index.html": "/intake/",
              "course/index.html": "/course/", "course/game.bundle.js": "/course/game.bundle.js"}
    for attempt in range(6):
        try:
            observed = {}
            for name, route in routes.items():
                content = subprocess.check_output([
                    "/usr/bin/curl", "--fail", "--silent", "--show-error",
                    "--max-time", "20", base + route,
                ])
                observed[name] = digest(content)
                if observed[name] != files[name]:
                    raise ValueError(f"Hosted bytes differ on {base}{route}")
            return observed
        except (OSError, subprocess.CalledProcessError, ValueError):
            if attempt == 5:
                raise
            time.sleep(3)


def probe_summary(log):
    lines = re.findall(r"^(\d+) of (\d+) probes pass.*$", log, re.M)
    if not lines or lines[-1][0] != lines[-1][1] or int(lines[-1][0]) == 0:
        raise RuntimeError("Expected a complete passing probe summary")
    return int(lines[-1][0])


def verify(repo, sha, branch, work, evidence):
    started = time.monotonic()
    log = evidence / "verify.log"
    receipt = dict(timestamp=timestamp(), git_sha=sha, branch=branch, log_file=str(log),
                   readiness_verdict="RUNNING", exit_code=None)
    save(STATE / "last-verify.json", receipt)
    try:
        archive = work / "source.tar"
        subprocess.run(["git", "-C", repo, "archive", "--output", archive, sha], check=True)
        subprocess.run(["tar", "-xf", archive, "-C", work], check=True)
        archive.unlink()
        version = subprocess.check_output(["node", "-v"], text=True).strip()
        if version.lstrip("v") != (work / ".node-version").read_text().strip().lstrip("v"):
            raise RuntimeError("Studio Node version differs from .node-version")
        run_logged(["npm", "ci", "--no-audit", "--no-fund"], work, log)
        run_logged(["npx", "playwright", "install", "chromium"], work, log)
        run_logged(["npm", "run", "verify"], work, log)
        text = log.read_text(errors="replace")
        if not re.search(r"RELEASE-READINESS\.md written — verdict PASS · 0 blocking entries", text):
            raise RuntimeError("Release readiness did not pass")
        tests = re.search(r"^ℹ pass (\d+)$", text, re.M)
        if not tests:
            raise RuntimeError("No unit test count in verification log")
        build = json.loads((work / "out/build.json").read_text())["build"]
        files = manifest(work / "out")
        save(evidence / "assets.json", files)
        receipt.update(build_id=build, file_count=len(files), node=version,
                       assets_sha256=digest((evidence / "assets.json").read_bytes()),
                       tests_pass=int(tests[1]), tests_fail=0, probes_pass=probe_summary(text),
                       exit_code=0, readiness_verdict="PASS")
        return receipt, files
    except BaseException as error:
        receipt.update(exit_code=getattr(error, "returncode", 1), readiness_verdict="FAIL",
                       error=str(error))
        raise
    finally:
        receipt["duration_seconds"] = round(time.monotonic() - started)
        save(evidence / "verify.json", receipt)
        save(STATE / "last-verify.json", receipt)


def publish(repo, work, evidence, verified, files):
    sha = verified["git_sha"]
    if verified["exit_code"] != 0 or clean_commit(repo) != sha or manifest(work / "out") != files:
        raise RuntimeError("Verification, source or built files changed before preview upload")
    log = evidence / "upload.log"
    receipt = dict(timestamp=timestamp(), git_sha=sha, git_branch=verified["branch"],
                   pages_branch="studio-preview", production_promoted=False,
                   build_id=verified["build_id"], verification=str(evidence / "verify.json"),
                   status="UPLOADING")
    save(STATE / "last-deploy.json", receipt)
    try:
        run_logged(["wrangler", "pages", "deploy", "out", "--project-name=life",
                    "--branch=studio-preview", "--commit-hash=" + sha], work, log)
        match = re.search(r"https://[a-f0-9]{8}\.life-5wz\.pages\.dev", log.read_text())
        if not match:
            raise RuntimeError("Missing immutable Pages URL")
        url = match[0]
        receipt["deployment_url"] = url
        receipt["hosted_assets"] = check_host(url, files)
        os.environ["LIFE_PROBE_BASE"] = url
        probes = evidence / "hosted-probes.log"
        run_logged(["node", "scripts/probes.mjs"], work, probes)
        receipt["probes_pass"] = probe_summary(probes.read_text())
        if receipt["probes_pass"] != verified["probes_pass"]:
            raise RuntimeError("Hosted and local probe counts differ")
        check_host(ALIAS, files)
        receipt.update(status="PASS", verified_at=timestamp(), alias=ALIAS)
        print(url, flush=True)
    except BaseException as error:
        receipt.update(status="FAIL", error=str(error))
        raise
    finally:
        save(evidence / "deploy.json", receipt)
        save(STATE / "last-deploy.json", receipt)


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("action", choices=["verify", "preview"])
    parser.add_argument("--repo", type=Path, default=ROOT / "prototype")
    args = parser.parse_args()
    os.umask(0o077)
    os.environ["PATH"] = f"{NODE}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
    os.environ["LIFE_BROWSER_CHANNEL"] = "chromium"
    for key in ("LIFE_PROBE_BASE", "UI_LANG"):
        os.environ.pop(key, None)
    repo = args.repo.resolve()
    if git(repo, "remote", "get-url", "origin") not in (
        "https://github.com/Nonarkara/life.git", "git@github.com:Nonarkara/life.git",
    ):
        raise RuntimeError("Expected the Life repository")
    STATE.mkdir(exist_ok=True)
    with (STATE / "preview.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        sha = clean_commit(repo)
        branch = git(repo, "branch", "--show-current")
        evidence = STATE / f"{sha[:12]}-{time.time_ns()}"
        evidence.mkdir()
        print(evidence, flush=True)
        with tempfile.TemporaryDirectory(prefix="life-preview-") as directory:
            work = Path(directory)
            verified, files = verify(repo, sha, branch, work, evidence)
            if args.action == "preview":
                publish(repo, work, evidence, verified, files)


if __name__ == "__main__":
    main()
