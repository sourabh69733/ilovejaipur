"""Serve the site for testing, with text files gzipped the way Cloudflare sends them.

python3 serve.py             this machine only, straight from the repo folder
python3 serve.py --wifi      other devices on the same network too, from a temporary copy that holds only the files
                             the site would publish (tracked by git and not listed in .assetsignore)

Add a number to use another port. Ctrl+C stops it and removes the copy.
"""
import contextlib, gzip, http.server, os, shutil, signal, socket, subprocess, sys, tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEXT = ('.js', '.css', '.html', '.json', '.svg', '.txt', '.xml', '.webmanifest')


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    root = REPO

    def __init__(self, *args):
        super().__init__(*args, directory=self.root)

    def log_message(self, *args):
        pass

    def list_directory(self, path):
        self.send_error(404)

    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            if not self.path.split('?')[0].endswith('/'):
                return super().do_GET()  # redirects to the folder address
            path = os.path.join(path, 'index.html')
        if not os.path.isfile(path):
            return self.send_error(404)
        with open(path, 'rb') as f:
            body = f.read()
        self.send_response(200)
        self.send_header('Content-Type', 'application/octet-stream' if path.endswith('.gz') else self.guess_type(path))
        self.send_header('Cache-Control', 'no-store')  # every load is a first load, so download sizes are real
        if path.endswith(TEXT) and 'gzip' in self.headers.get('Accept-Encoding', ''):
            body = gzip.compress(body)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def names(*args):
    out = subprocess.run(['git', 'ls-files', '-z', *args], cwd=REPO, capture_output=True, check=True).stdout
    return {n for n in out.decode().split('\0') if n}


def copy_site(to):
    left_out = names('-c', '-i', '-X', '.assetsignore')
    if 'wrangler.jsonc' not in left_out:
        sys.exit('.assetsignore did not apply, so nothing is served.')
    site = sorted(names() - left_out)
    for name in site:
        source = os.path.join(REPO, name)
        if os.path.isfile(source) and not os.path.islink(source):
            os.makedirs(os.path.dirname(os.path.join(to, name)), exist_ok=True)
            shutil.copyfile(source, os.path.join(to, name))
    print(f'Serving a copy of {len(site)} site files. Restart to pick up changes.')


def wifi_address():
    for port in ('en0', 'en1'):
        found = subprocess.run(['ipconfig', 'getifaddr', port], capture_output=True, text=True).stdout.strip()
        if found:
            return found
    sys.exit('No Wi-Fi address found. Is this Mac on Wi-Fi?')


def main():
    wifi = '--wifi' in sys.argv
    port = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8377)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit())
    with tempfile.TemporaryDirectory(prefix='jaipur-site-') if wifi else contextlib.nullcontext() as copy:
        if wifi:
            copy_site(copy)
            Handler.root = copy
        host = wifi_address() if wifi else '127.0.0.1'
        http.server.ThreadingHTTPServer.request_queue_size = 128
        server = http.server.ThreadingHTTPServer((host, port), Handler)
        print(f'http://{host if wifi else "localhost"}:{port}/jaipur-3d-map/{"?test" if wifi else ""}', flush=True)
        with contextlib.suppress(KeyboardInterrupt):
            server.serve_forever()


main()
