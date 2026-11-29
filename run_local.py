import http.server
import socket
from pathlib import Path

PORT = 8080
ROOT = Path(__file__).resolve().parent


def get_lan_ip():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("8.8.8.8", 80))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


class AppHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)


if __name__ == "__main__":
    lan_ip = get_lan_ip()
    with http.server.ThreadingHTTPServer(("0.0.0.0", PORT), AppHandler) as httpd:
        print("PTIT Parking đang chạy tại:")
        print(f"  - Trên máy tính: http://localhost:{PORT}")
        print(f"  - Trên điện thoại (cùng Wi-Fi): http://{lan_ip}:{PORT}")
        print("Nhấn Ctrl+C để dừng.")
        httpd.serve_forever()
