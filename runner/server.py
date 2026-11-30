import json, os, sys
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from session_store import SessionStore
from screenshot_store import ScreenshotStore
from queue_manager import SingleWorkerQueue
from browser_worker import run_job
from adapters.authorized_platform import detect_mode

store = SessionStore()
shots = ScreenshotStore()
job_queue = SingleWorkerQueue(lambda job: run_job(job, store, shots))

class RunnerHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _send_json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Tab-Id")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        run_id = qs.get("runId", [None])[0]

        if parsed.path == "/api/auth/me":
            self._send_json(200, {"role": "runner", "mode": detect_mode(), "concurrency": 1})
        elif parsed.path == "/api/solve/status":
            since = int(qs.get("since", ["0"])[0] or 0)
            self._send_json(200, store.serialize_status(run_id, since, job_queue.stats()))
        elif parsed.path == "/api/solve/screenshot":
            ver = int(qs.get("version", ["0"])[0] or 0)
            self._send_json(200, shots.get_frame(run_id, ver))
        else:
            self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length).decode("utf-8") if length else "{}"
        data = json.loads(raw or "{}")

        if parsed.path == "/api/solve/start":
            if not data.get("subjectId") or not data.get("loginUrl") or not data.get("targetUrl"):
                self._send_json(400, {"error": "Missing required fields"})
                return
            run_id = store.create_run(data)
            job = {
                "runId": run_id,
                "subjectId": data.get("subjectId"),
                "loginUrl": data.get("loginUrl"),
                "targetUrl": data.get("targetUrl"),
                "username": data.get("username", ""),
                "password": data.get("password", ""),
                "maxSteps": data.get("maxSteps", 50),
                "skipOverlays": bool(data.get("skipOverlays", True))
            }
            data["password"] = None
            job_queue.enqueue(job)
            self._send_json(200, {"ok": True, "runId": run_id})
        elif parsed.path == "/api/solve/stop":
            ok = store.request_stop(data.get("runId"))
            self._send_json(200, {"ok": ok})
        else:
            self._send_json(404, {"error": "Not found"})

if __name__ == "__main__":
    port = int(os.environ.get("RUNNER_PORT", "8787"))
    srv = ThreadingHTTPServer(("127.0.0.1", port), RunnerHandler)
    print(f"Local Runner listening on http://127.0.0.1:{port} (mode={detect_mode()})")
    srv.serve_forever()
