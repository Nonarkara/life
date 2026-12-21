#!/usr/bin/env python3
"""Dynamic HTTP/1.1 preview server for Life2.0 Studio staging.

Resolves /Volumes/Data/Projects/life/prototype/out on EVERY request so atomic
renameSync() rebuilds are served immediately without stale directory handles.
Binds strictly to 127.0.0.1:42518 (separate from Codex Phase A rehearsal on 42517).
"""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

DEFAULT_ROOT = Path("/Volumes/Data/Projects/life/prototype/out")
NO_STORE_SUFFIXES = (".html", ".json", ".webmanifest", ".js", ".mjs")
EXTRA_TYPES = {
    ".mjs": "text/javascript; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".glb": "model/gltf-binary",
    ".woff2": "font/woff2",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".txt": "text/plain; charset=utf-8",
}


class DynamicPreviewHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    root: Path = DEFAULT_ROOT

    def log_message(self, format, *args):
        return

    def _resolve(self):
        raw_path = unquote(urlsplit(self.path).path)
        root_real = self.root.resolve()
        candidate = (root_real / raw_path.lstrip("/")).resolve()
        if candidate != root_real and root_real not in candidate.parents:
            return None
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.is_file():
            return None
        return candidate

    def _serve(self, head_only=False):
        target = self._resolve()
        if target is None:
            body = b"Not Found\n"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if not head_only:
                self.wfile.write(body)
            return
        try:
            data = target.read_bytes()
        except OSError:
            self.send_response(503)
            self.send_header("Content-Length", "0")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return
        suffix = target.suffix.lower()
        ctype = EXTRA_TYPES.get(suffix) or mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        if suffix in NO_STORE_SUFFIXES or target.name in ("build.json", "offline-worker.js", "offline-kit.json"):
            self.send_header("Cache-Control", "no-store")
        else:
            self.send_header("Cache-Control", "public, max-age=300")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if not head_only:
            try:
                self.wfile.write(data)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def do_GET(self):
        self._serve(head_only=False)

    def do_HEAD(self):
        self._serve(head_only=True)


class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True
    request_queue_size = 128


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=42518)
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    args = parser.parse_args()
    DynamicPreviewHandler.root = args.root
    server = ReusableServer((args.host, args.port), DynamicPreviewHandler)
    print(f"[studio-preview] Serving {args.root} on http://{args.host}:{args.port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
