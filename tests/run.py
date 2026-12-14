#!/usr/bin/env python3
"""Runs the test suite in headless Chrome (real time, so requestAnimationFrame works).

Serves the project over http, opens tests/index.html and waits for the page to POST its
result to /__report. Exit code: 0 all passed, 1 some failed, 2 could not run.

Usage: python3 tests/run.py        (CHROME=/path/to/chrome to override the browser)
"""
import functools, http.server, json, os, shutil, subprocess, sys, tempfile, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIMEOUT = int(os.environ.get('TIMEOUT', '240'))
done = threading.Event()
result = {}


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/__report':
            self.send_error(404)
            return
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        result.update(json.loads(body))
        self.send_response(204)
        self.end_headers()
        done.set()

    def log_message(self, *args):
        pass


def find_chrome():
    if os.environ.get('CHROME'):
        return os.environ['CHROME']
    for name in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'):
        path = shutil.which(name)
        if path:
            return path
    return None


def main():
    chrome = find_chrome()
    if not chrome:
        print('No se encontró Chrome/Chromium (definí CHROME=...).', file=sys.stderr)
        return 2
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_address[1]}/tests/index.html'
    profile = tempfile.mkdtemp()
    flags = ['--headless=new', '--disable-gpu', f'--user-data-dir={profile}', '--no-first-run']
    if hasattr(os, 'geteuid') and os.geteuid() == 0:
        flags.append('--no-sandbox')
    proc = subprocess.Popen([chrome, *flags, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        finished = done.wait(TIMEOUT)
    finally:
        proc.terminate()
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()
        server.shutdown()
        shutil.rmtree(profile, ignore_errors=True)
    if not finished:
        print(f'La suite no terminó en {TIMEOUT} s.', file=sys.stderr)
        return 2
    if result['report']:
        print(result['report'] + '\n')
    print(f"{result['passed']} pasaron, {result['failed']} fallaron ({result['passed'] + result['failed']} pruebas)")
    return 1 if result['failed'] else 0


sys.exit(main())
