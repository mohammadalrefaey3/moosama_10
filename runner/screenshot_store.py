import threading, urllib.parse

class ScreenshotStore:
    def __init__(self):
        self._lock = threading.Lock()
        self._frames = {}

    def save_frame(self, run_id, data_url):
        with self._lock:
            prev = self._frames.get(run_id, {"version": 0})
            ver = prev["version"] + 1
            self._frames[run_id] = {"version": ver, "dataUrl": data_url}
            return ver

    def make_telemetry_svg(self, mode_label, title, url, progress):
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
        <rect width="800" height="420" fill="#070a14"/>
        <rect x="0" y="0" width="800" height="44" fill="#13182b"/>
        <circle cx="24" cy="22" r="6" fill="#10b981"/>
        <text x="44" y="27" fill="#34d399" font-family="monospace" font-size="13">LOCAL PYTHON RUNNER ({mode_label})</text>
        <rect x="34" y="70" width="732" height="314" rx="14" fill="#0f1426" stroke="#2a3150"/>
        <text x="740" y="120" text-anchor="end" fill="#a78bfa" font-family="sans-serif" font-size="20" font-weight="bold">{title}</text>
        <text x="740" y="160" text-anchor="end" fill="#e5e7eb" font-family="monospace" font-size="13">{url}</text>
        <rect x="60" y="210" width="680" height="16" rx="8" fill="#1e243b"/>
        <rect x="60" y="210" width="{int(6.8 * progress)}" height="16" rx="8" fill="#10b981"/>
        <text x="740" y="265" text-anchor="end" fill="#9ca3af" font-family="sans-serif" font-size="14">Progress: {progress}% | Credentials kept in RAM only</text>
        </svg>'''
        return "data:image/svg+xml;charset=utf-8," + urllib.parse.quote(svg)

    def get_frame(self, run_id, client_version=0):
        with self._lock:
            frame = self._frames.get(run_id)
            if not frame or frame["version"] <= client_version:
                return {"updated": False, "version": client_version, "dataUrl": ""}
            return {"updated": True, "version": frame["version"], "dataUrl": frame["dataUrl"]}

    def clear(self, run_id):
        with self._lock:
            self._frames.pop(run_id, None)
