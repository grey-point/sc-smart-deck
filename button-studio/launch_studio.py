#!/usr/bin/env python3
"""Launch the offline Studio and delegate local package generation to the existing bridge."""
from __future__ import annotations
import argparse, hashlib, http.server, io, pathlib, secrets, subprocess, sys, tempfile, threading, webbrowser, zipfile

STUDIO = pathlib.Path(__file__).resolve().parent
ROOT = STUDIO.parent
ARCHIVE = ROOT / 'recovery' / 'SC-Smart-Deck-v0.2.43-LIVE.zip'
BRIDGE = STUDIO / 'bridge' / 'apply_button_studio.py'
INSTALLER = 'SC-Smart-Deck-v0.2.43.5-Button-Studio.streamDeckPlugin'
MAX_TRANSFER = 64 * 1024 * 1024
MAX_EXPANDED = 128 * 1024 * 1024

def load_baseline():
    raw = ARCHIVE.read_bytes()
    if hashlib.sha256(raw).hexdigest() != '64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c':
        raise ValueError('Archived original plugin checksum mismatch')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        return archive.read('com.jbj.sc-smart-deck.streamDeckPlugin')

class LocalServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, address, html, baseline):
        super().__init__(address, Handler)
        self.token = secrets.token_urlsafe(32)
        self.origin = 'http://127.0.0.1:' + str(self.server_port)
        self.host = self.origin.split('://', 1)[1]
        self.html = html.replace('<head>', '<head><meta name="sc-local-generator" content="' + self.token + '">', 1).encode('utf8')
        self.baseline = baseline
        self.build_lock = threading.Lock()

class Handler(http.server.BaseHTTPRequestHandler):
    server: LocalServer
    def setup(self):
        super().setup()
        self.connection.settimeout(60)

    def reply(self, status, content, kind='text/plain; charset=utf-8', filename=None):
        if isinstance(content, str):
            content = content.encode('utf8')
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        if filename:
            self.send_header('Content-Disposition', 'attachment; filename="' + filename + '"')
        self.end_headers()
        self.wfile.write(content)

    def valid_host(self):
        return self.headers.get('Host') == self.server.host

    def do_GET(self):
        if not self.valid_host():
            return self.reply(403, 'Local host required')
        if self.path not in ('/', '/index.html'):
            return self.reply(404, 'Not found')
        return self.reply(200, self.server.html, 'text/html; charset=utf-8')

    def do_POST(self):
        if self.path != '/generate-plugin':
            return self.reply(404, 'Not found')
        if not self.valid_host() or self.headers.get('Origin') != self.server.origin or not secrets.compare_digest(self.headers.get('X-SC-Generator-Token', ''), self.server.token):
            return self.reply(403, 'Local Studio session required')
        if self.headers.get('Content-Type') != 'application/zip' or self.headers.get('Transfer-Encoding'):
            return self.reply(415, 'Expected a Studio transfer ZIP')
        try:
            size = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            return self.reply(400, 'Invalid content length')
        if not 0 < size <= MAX_TRANSFER:
            return self.reply(413, 'Transfer exceeds local builder size limit')
        if not self.server.build_lock.acquire(blocking=False):
            return self.reply(409, 'A plugin build is already running')
        try:
            body = self.rfile.read(size)
            if len(body) != size:
                return self.reply(400, 'Incomplete transfer')
            with zipfile.ZipFile(io.BytesIO(body)) as bundle:
                entries = bundle.infolist()
                if len(entries) > 2200 or sum(i.file_size for i in entries) > MAX_EXPANDED or any(i.flag_bits & 1 for i in entries):
                    return self.reply(413, 'Transfer archive exceeds builder limits')
            with tempfile.TemporaryDirectory(prefix='sc-studio-build-') as temp:
                folder = pathlib.Path(temp)
                plugin = folder / 'original.streamDeckPlugin'
                transfer = folder / 'transfer.zip'
                output = folder / INSTALLER
                plugin.write_bytes(self.server.baseline)
                transfer.write_bytes(body)
                result = subprocess.run([sys.executable, str(BRIDGE), '--plugin', str(plugin), '--studio', str(transfer), '--out', str(output)], capture_output=True, text=True, timeout=180)
                if result.returncode or not output.is_file():
                    print(result.stderr or result.stdout or 'Bridge failed', file=sys.stderr, flush=True)
                    return self.reply(422, 'Builder rejected the transfer. See local launcher console.')
                return self.reply(200, output.read_bytes(), 'application/zip', INSTALLER)
        except (zipfile.BadZipFile, ValueError):
            return self.reply(400, 'Invalid transfer archive')
        except subprocess.TimeoutExpired:
            return self.reply(504, 'Local builder timed out')
        except OSError as exc:
            print(str(exc), file=sys.stderr, flush=True)
            return self.reply(500, 'Local builder I/O error')
        finally:
            self.server.build_lock.release()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765, help='Stable local port for saved browser designs')
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    baseline = load_baseline()
    subprocess.run([sys.executable, str(STUDIO / 'src' / 'build.py')], check=True)
    html = (STUDIO / 'release' / 'index.html').read_text(encoding='utf8')
    with LocalServer(('127.0.0.1', args.port), html, baseline) as server:
        print('Studio ready: ' + server.origin, flush=True)
        if not args.no_browser:
            webbrowser.open(server.origin)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == '__main__':
    main()
