const RUNNER_BASE = localStorage.getItem('runner_base_url') || 'http://127.0.0.1:8787';

export function getTabId() {
  let id = sessionStorage.getItem('solver_tab_id');
  if (!id) {
    id = 'tab-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
    sessionStorage.setItem('solver_tab_id', id);
  }
  return id;
}

async function apiFetch(path, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(RUNNER_BASE + path, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Tab-Id': getTabId(),
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkRunnerHealth() {
  try {
    const data = await apiFetch('/api/auth/me', { method: 'GET' }, 1500);
    return { online: true, info: data };
  } catch {
    return { online: false, info: null };
  }
}

export function apiStartRun(payload) {
  return apiFetch('/api/solve/start', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function apiStopRun(runId) {
  return apiFetch('/api/solve/stop', {
    method: 'POST',
    body: JSON.stringify({ runId })
  });
}

export function apiGetStatus(runId, since = 0) {
  const q = new URLSearchParams({ runId: runId || '', since: String(since) });
  return apiFetch(`/api/solve/status?${q.toString()}`, { method: 'GET' });
}

export function apiGetScreenshot(runId, version = 0) {
  const q = new URLSearchParams({ runId: runId || '', version: String(version) });
  return apiFetch(`/api/solve/screenshot?${q.toString()}`, { method: 'GET' });
}
