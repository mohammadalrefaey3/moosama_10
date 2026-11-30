import queue, threading

class SingleWorkerQueue:
    def __init__(self, worker_fn):
        self._q = queue.Queue()
        self._active = 0
        self._lock = threading.Lock()
        self._worker_fn = worker_fn
        t = threading.Thread(target=self._loop, daemon=True)
        t.start()

    def enqueue(self, job):
        self._q.put(job)

    def stats(self):
        with self._lock:
            return {"position": self._q.qsize(), "active": self._active, "max": 1}

    def _loop(self):
        while True:
            job = self._q.get()
            with self._lock:
                self._active = 1
            try:
                self._worker_fn(job)
            finally:
                with self._lock:
                    self._active = 0
                self._q.task_done()
