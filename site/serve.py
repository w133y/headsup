#!/usr/bin/env python3
"""Static server for the site. /ext/*.js comes straight from extension/src, so the demo always runs the real code.
Usage: python site/serve.py [port]"""
import http.server, os, sys

SITE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(SITE), "extension", "src")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a):
        super().__init__(*a, directory=SITE)

    def translate_path(self, path):
        full = super().translate_path(path)
        rel = os.path.relpath(full, SITE).split(os.sep)
        return os.path.join(SRC, rel[1]) if len(rel) == 2 and rel[0] == "ext" else full

    def send_head(self):
        path = self.translate_path(self.path)
        hidden = any(x.startswith(".") for x in os.path.relpath(path, os.path.dirname(SITE)).split(os.sep))
        if hidden or path.endswith(".py") or (os.path.isdir(path) and os.path.abspath(path) != SITE):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8091
    http.server.ThreadingHTTPServer.request_queue_size = 128  # the default of 5 refuses connections in a burst
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
