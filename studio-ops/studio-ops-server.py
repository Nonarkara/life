#!/usr/bin/env python3
"""Life2.0 Studio Operations Dashboard (read-only status & receipts).

Binds strictly to 127.0.0.1:42519 (designed to sit behind Cloudflare Zero Trust
Access when exposed at ops.life.nonarkara.org via Cloudflare Tunnel).
"""

import argparse
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import html
import json
from pathlib import Path
import shutil
import socket
import subprocess
from urllib.request import urlopen

REPO = Path("/Volumes/Data/Projects/life/prototype")
OPS_STATE = Path("/Volumes/Data/Projects/life/studio-ops/state")
REHEARSAL_SNAPSHOT = Path.home() / "Library/Application Support/Life2 Studio Rehearsal/state/status.json"
PREVIEW_URL = "http://127.0.0.1:42518"
ROLLBACK_ID = "3894493d-b358-436a-818e-cfd961985308"


def read_json(path: Path):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return None


def git_info():
    branch = sha = "unknown"
    try:
        branch = subprocess.check_output(
            ["git", "-C", str(REPO), "branch", "--show-current"], text=True, timeout=3
        ).strip()
        sha = subprocess.check_output(
            ["git", "-C", str(REPO), "rev-parse", "--short", "HEAD"], text=True, timeout=3
        ).strip()
        dirty = bool(subprocess.check_output(
            ["git", "--no-optional-locks", "-C", str(REPO), "status", "--porcelain"], text=True, timeout=2
        ).strip())
        return {"branch": branch, "sha": sha, "dirty": dirty}
    except subprocess.TimeoutExpired:
        return {"branch": branch, "sha": sha, "dirty": None}
    except (OSError, subprocess.CalledProcessError):
        return {"branch": "unknown", "sha": "unknown", "dirty": None}


def preview_health():
    try:
        with urlopen(PREVIEW_URL + "/build.json", timeout=1.5) as resp:
            data = json.load(resp)
            return {"online": True, "build": data.get("build")}
    except Exception:
        return {"online": False, "build": None}


def disk_info():
    usage = shutil.disk_usage("/Volumes/Data")
    return {
        "total_gb": round(usage.total / (1024 ** 3), 1),
        "free_gb": round(usage.free / (1024 ** 3), 1),
        "used_percent": round(usage.used / usage.total * 100, 1),
    }


def collect_status():
    local_build = read_json(REPO / "out/build.json") or {}
    rehearsal = read_json(REHEARSAL_SNAPSHOT)
    rehearsal_summary = None
    if rehearsal:
        rehearsal_summary = {
            "build": rehearsal.get("build"),
            "last_heartbeat": rehearsal.get("last_heartbeat"),
            "canaries": rehearsal.get("canaries"),
            "preview_passes": rehearsal.get("preview_passes"),
            "unique_reports": rehearsal.get("unique_reports"),
            "complete": rehearsal.get("complete"),
            "note": "Last recorded heartbeat " + str(rehearsal.get("last_heartbeat")),
        }
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "hostname": socket.gethostname(),
        "git": git_info(),
        "local_build": local_build.get("build"),
        "preview": preview_health(),
        "last_verify": read_json(OPS_STATE / "last-verify.json"),
        "last_deploy": read_json(OPS_STATE / "last-deploy.json"),
        "rollback_production_deployment_id": ROLLBACK_ID,
        "disk_volumes_data": disk_info(),
        "phase_a_rehearsal": rehearsal_summary,
    }


def render_html(status):
    e = lambda v: html.escape(str(v) if v is not None else "—")
    lv = status.get("last_verify") or {}
    ld = status.get("last_deploy") or {}
    prev = status.get("preview") or {}
    disk = status.get("disk_volumes_data") or {}
    git = status.get("git") or {}
    reh = status.get("phase_a_rehearsal") or {}
    verify_ok = lv.get("exit_code") == 0 and lv.get("readiness_verdict") == "PASS"
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Life2.0 Studio Ops</title>
<style>
  :root {{ --paper:#f4f0e6; --ink:#172a27; --muted:#4f605c; --line:#d3ccba; --amber:#d97706; --ok:#1e6b45; --bad:#9b2c2c; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background:var(--paper); color:var(--ink); }}
  main {{ max-width:960px; margin:0 auto; padding:32px 20px; }}
  header {{ display:flex; justify-content:space-between; align-items:baseline; border-bottom:2px solid var(--ink); padding-bottom:12px; margin-bottom:24px; gap:12px; flex-wrap:wrap; }}
  h1 {{ margin:0; font-size:22px; letter-spacing:-0.01em; }}
  .meta {{ color:var(--muted); font-size:13px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:16px; margin-bottom:20px; }}
  section {{ background:#fbf9f3; border:1px solid var(--line); padding:16px; }}
  h2 {{ margin:0 0 10px; font-size:13px; text-transform:uppercase; letter-spacing:0.06em; color:var(--muted); }}
  dl {{ margin:0; display:grid; grid-template-columns:auto 1fr; gap:6px 12px; font-size:14px; }}
  dt {{ color:var(--muted); }}
  dd {{ margin:0; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; word-break:break-all; }}
  .ok {{ color:var(--ok); font-weight:600; }}
  .bad {{ color:var(--bad); font-weight:600; }}
  a {{ color:#124a42; }}
  .note {{ font-size:13px; color:var(--muted); margin:12px 0 0; }}
</style>
</head>
<body>
<main>
  <header>
    <h1>Life2.0 · Studio Operations</h1>
    <div class="meta">{e(status.get("hostname"))} · updated {e(status.get("generated_at"))} · <a href="/api/status">JSON</a></div>
  </header>
  <div class="grid">
    <section>
      <h2>Source &amp; Local Build</h2>
      <dl>
        <dt>Branch</dt><dd>{e(git.get("branch"))} ({e(git.get("sha"))})</dd>
        <dt>Clean</dt><dd>{e("yes" if git.get("dirty") is False else "dirty" if git.get("dirty") else "unknown")}</dd>
        <dt>out/build</dt><dd>{e(status.get("local_build"))}</dd>
        <dt>Preview</dt><dd class="{'ok' if prev.get('online') else 'bad'}">{e('ONLINE · ' + str(prev.get('build')) if prev.get('online') else 'OFFLINE')}</dd>
      </dl>
      <p class="note">Local preview: <a href="{PREVIEW_URL}">{PREVIEW_URL}</a></p>
    </section>
    <section>
      <h2>Last Studio Verify</h2>
      <dl>
        <dt>Verdict</dt><dd class="{'ok' if verify_ok else 'bad'}">{e('PASS' if verify_ok else 'NOT PASSED' if lv else 'Not run yet')}</dd>
        <dt>Build</dt><dd>{e(lv.get("build_id"))}</dd>
        <dt>Commit</dt><dd>{e((lv.get("git_sha") or "")[:12])}</dd>
        <dt>Tests</dt><dd>{e(f"{lv.get('tests_pass')} pass / {lv.get('tests_fail')} fail" if lv.get("tests_pass") is not None else "—")}</dd>
        <dt>Duration</dt><dd>{e(f"{lv.get('duration_seconds')}s" if lv.get("duration_seconds") is not None else "—")}</dd>
        <dt>At</dt><dd>{e(lv.get("timestamp"))}</dd>
      </dl>
    </section>
    <section>
      <h2>Cloudflare Pages Deploy</h2>
      <dl>
        <dt>Branch</dt><dd>{e(ld.get("pages_branch"))}</dd>
        <dt>Status</dt><dd>{e(ld.get("status"))}</dd>
        <dt>Commit</dt><dd>{e((ld.get("git_sha") or "")[:12])}</dd>
        <dt>Build</dt><dd>{e(ld.get("build_id"))}</dd>
        <dt>URL</dt><dd>{f'<a href="{e(ld.get("deployment_url"))}">{e(ld.get("deployment_url"))}</a>' if ld.get("deployment_url") else "—"}</dd>
        <dt>Prod Rollback</dt><dd>{e(status.get("rollback_production_deployment_id"))}</dd>
      </dl>
      <p class="note">Public site: <a href="https://life.nonarkara.org">https://life.nonarkara.org</a></p>
    </section>
    <section>
      <h2>Storage &amp; Phase A Rehearsal</h2>
      <dl>
        <dt>/Volumes/Data</dt><dd>{e(disk.get("free_gb"))} GB free ({e(disk.get("used_percent"))}% used)</dd>
        <dt>Rehearsal</dt><dd>build {e(reh.get("build"))}</dd>
        <dt>Canaries</dt><dd>{e(reh.get("preview_passes"))} / {e(reh.get("canaries"))} passed (snapshot)</dd>
      </dl>
      <p class="note">{e(reh.get("note"))}</p>
    </section>
  </div>
</main>
</body>
</html>
"""


class OpsHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):
        return

    def _send(self, code, ctype, body: bytes):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/status"):
            payload = json.dumps(collect_status(), indent=2).encode("utf-8")
            self._send(200, "application/json; charset=utf-8", payload)
            return
        if self.path in ("/", "/index.html"):
            page = render_html(collect_status()).encode("utf-8")
            self._send(200, "text/html; charset=utf-8", page)
            return
        self._send(404, "text/plain; charset=utf-8", b"Not Found\n")


class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=42519)
    args = parser.parse_args()
    server = ReusableServer((args.host, args.port), OpsHandler)
    print(f"[studio-ops] Dashboard listening on http://{args.host}:{args.port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
