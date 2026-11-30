import threading, uuid, time

class SessionStore:
    def __init__(self):
        self._lock = threading.Lock()
        self._runs = {}
        self._latest_id = None

    def create_run(self, meta):
        run_id = "run-" + uuid.uuid4().hex[:10]
        with self._lock:
            self._runs[run_id] = {
                "runId": run_id,
                "state": "queued",
                "phase": "\u0641\u064a \u0627\u0644\u0637\u0627\u0628\u0648\u0631",
                "url": meta.get("loginUrl", "-"),
                "activity": "\u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u062f\u0648\u0631 \u0627\u0644\u062a\u0634\u063a\u064a\u0644...",
                "progress": 0,
                "startedAt": time.time(),
                "finishedAt": None,
                "logs": [],
                "stop_event": threading.Event()
            }
            self._latest_id = run_id
        return run_id

    def get_run(self, run_id=None):
        with self._lock:
            target = run_id or self._latest_id
            return self._runs.get(target)

    def update_run(self, run_id, **fields):
        with self._lock:
            run = self._runs.get(run_id)
            if run:
                run.update(fields)

    def add_log(self, run_id, text, level="info"):
        with self._lock:
            run = self._runs.get(run_id)
            if not run:
                return
            seq = len(run["logs"]) + 1
            run["logs"].append({"seq": seq, "text": text, "level": level})

    def request_stop(self, run_id=None):
        with self._lock:
            target = run_id or self._latest_id
            run = self._runs.get(target)
            if not run:
                return False
            run["stop_event"].set()
            if run["state"] in ("queued", "starting", "running"):
                run["state"] = "stopped"
                run["phase"] = "\u062a\u0645 \u0627\u0644\u0625\u064a\u0642\u0627\u0641"
                run["activity"] = "\u062a\u0645 \u0625\u064a\u0642\u0627\u0641 \u0627\u0644\u062c\u0644\u0633\u0629 \u064a\u062f\u0648\u064a\u064b\u0627."
                run["finishedAt"] = time.time()
                seq = len(run["logs"]) + 1
                run["logs"].append({"seq": seq, "text": "[Runner] \u062a\u0645 \u0625\u064a\u0642\u0627\u0641 \u0627\u0644\u062c\u0644\u0633\u0629 \u0648\u062a\u0646\u0638\u064a\u0641 \u0627\u0644\u0630\u0627\u0643\u0631\u0629.", "level": "warn"})
            return True

    def serialize_status(self, run_id=None, since=0, queue_info=None):
        with self._lock:
            target = run_id or self._latest_id
            run = self._runs.get(target)
            if not run:
                return {"runId": "", "state": "idle", "phase": "\u0641\u064a \u0627\u0646\u062a\u0638\u0627\u0631 \u0627\u0644\u0625\u0639\u062f\u0627\u062f", "url": "-", "activity": "\u062c\u0627\u0647\u0632 \u0644\u0644\u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u062d\u0644\u064a.", "progress": 0, "logs": [], "queue": queue_info or {"position": 0, "active": 0, "max": 1}}
            return {
                "runId": run["runId"],
                "state": run["state"],
                "phase": run["phase"],
                "url": run["url"],
                "activity": run["activity"],
                "progress": run["progress"],
                "logs": [l for l in run["logs"] if l["seq"] > since],
                "queue": queue_info or {"position": 0, "active": 0, "max": 1}
            }
