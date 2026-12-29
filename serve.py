"""Local dev server. Run `python3 serve.py`, then open http://localhost:5173"""
import functools
import http.server
import pathlib

PORT = 5173


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # The stock backlog of 5 resets connections when the browser fetches every module at once.
    request_queue_size = 64


if __name__ == '__main__':
    root = pathlib.Path(__file__).resolve().parent
    with Server(('127.0.0.1', PORT), functools.partial(Handler, directory=str(root))) as server:
        print(f'http://localhost:{PORT}', flush=True)
        server.serve_forever()
