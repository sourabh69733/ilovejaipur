"""Serve the site on this machine only, with text files gzipped the way Cloudflare sends them.

python3 serve.py [port]      then open http://localhost:8377/jaipur-3d-map/

python3 -m http.server also works, but it drops connections when a page asks for many files at once.
"""
import gzip, http.server, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEXT = ('.js', '.css', '.html', '.json', '.svg', '.txt')


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def __init__(self, *args):
        super().__init__(*args, directory=ROOT)

    def log_message(self, *args):
        pass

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
        self.send_header('Cache-Control', 'no-cache')
        if path.endswith(TEXT) and 'gzip' in self.headers.get('Accept-Encoding', ''):
            body = gzip.compress(body)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


http.server.ThreadingHTTPServer.request_queue_size = 128
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8377
print(f'http://localhost:{port}/jaipur-3d-map/')
http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
