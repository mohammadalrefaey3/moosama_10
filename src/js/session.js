import { setState } from './state.js';
import { getSubjectById } from './subjects.js';
import { startMockRun, stopMockRun, getMockStatus } from './mockRunner.js';
import { checkRunnerHealth, apiStartRun, apiStopRun, apiGetStatus, apiGetScreenshot } from './api.js';
import { resetLogs, syncLogs, getLastSeq } from './logs.js';
import { resetPreview, updatePreview } from './preview.js';
import { showToast } from './notifications.js';

let pollTimer = null;
let useLocalRunner = false;
let activeRunId = '';
let lastShotVersion = 0;

function renderStatusUI(status) {
  const pill = document.getElementById('globalStatusPill');
  const pillText = document.getElementById('globalStatusText');
  const phaseBadge = document.getElementById('phaseBadge');
  const phaseText = document.getElementById('phaseActivityText');
  const phaseUrl = document.getElementById('phaseUrlText');
  const progressBar = document.getElementById('progressBar');
  const queuePos = document.getElementById('queuePos');
  const queueActive = document.getElementById('queueActive');
  const queueMsg = document.getElementById('queueMsg');
  const startBtn = document.getElementById('startRunBtn');
  const stopBtn = document.getElementById('stopRunBtn');

  const isRunning = ['queued', 'starting', 'running'].includes(status.state);

  if (pill) pill.dataset.state = status.state;
  const labels = {
    idle: '\u062c\u0627\u0647\u0632 \u0644\u0644\u0628\u062f\u0621',
    queued: '\u0641\u064a \u0627\u0644\u0637\u0627\u0628\u0648\u0631...',
    starting: '\u062c\u0627\u0631\u064d \u0628\u062f\u0621 \u0627\u0644\u0645\u062a\u0635\u0641\u062d...',
    running: '\u064a\u0639\u0645\u0644 \u0627\u0644\u0622\u0646',
    done: '\u0627\u0643\u062a\u0645\u0644\u062a \u0627\u0644\u062c\u0644\u0633\u0629',
    stopped: '\u062a\u0645 \u0627\u0644\u0625\u064a\u0642\u0627\u0641',
    error: '\u062a\u0648\u0642\u0641 \u0628\u062e\u0637\u0623'
  };
  if (pillText) pillText.textContent = labels[status.state] || status.state;
  if (phaseBadge) phaseBadge.textContent = status.phase;
  if (phaseText) phaseText.textContent = status.activity;
  if (phaseUrl) phaseUrl.textContent = status.url && status.url !== '-' ? status.url : '';
  if (progressBar) progressBar.style.width = `${status.progress || 0}%`;

  const q = status.queue || { position: isRunning ? 1 : '-', active: isRunning ? 1 : 0, max: 1 };
  if (queuePos) queuePos.textContent = isRunning ? String(q.position || 1) : '-';
  if (queueActive) queueActive.textContent = `${q.active || (isRunning ? 1 : 0)} / ${q.max || 1}`;
  if (queueMsg) queueMsg.textContent = isRunning ? '\u0642\u064a\u062f \u0627\u0644\u062a\u0646\u0641\u064a\u0630' : '\u0645\u062a\u0627\u062d';

  if (startBtn) startBtn.hidden = isRunning;
  if (stopBtn) stopBtn.hidden = !isRunning;

  syncLogs(status.logs || []);
  if (status.previewUrl) {
    updatePreview(status.previewVersion, status.previewUrl);
  }

  if (!isRunning && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
    setState({ runState: status.state, password: '' });
    const pwdInput = document.getElementById('passwordInput');
    if (pwdInput) pwdInput.value = '';
    if (status.state === 'done') showToast('\u0627\u0643\u062a\u0645\u0644\u062a \u0627\u0644\u062c\u0644\u0633\u0629 \u0628\u0646\u062c\u0627\u062d!', 'success');
  }
}

export async function beginSession(wizardState) {
  const subject = getSubjectById(wizardState.subjectId);
  if (!subject) return;

  resetLogs();
  resetPreview();
  lastShotVersion = 0;
  setState({ runState: 'starting' });

  const health = await checkRunnerHealth();
  useLocalRunner = health.online;

  if (useLocalRunner) {
    try {
      const res = await apiStartRun(wizardState);
      activeRunId = res.runId;
      showToast('\u062a\u0645 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0640 Local Python Runner!', 'success');
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(async () => {
        try {
          const st = await apiGetStatus(activeRunId, getLastSeq());
          renderStatusUI(st);
          const shot = await apiGetScreenshot(activeRunId, lastShotVersion);
          if (shot.updated && shot.dataUrl) {
            lastShotVersion = shot.version;
            updatePreview(shot.version, shot.dataUrl);
          }
        } catch (err) {
          clearInterval(pollTimer);
          pollTimer = null;
          showToast('\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0645\u0634\u063a\u0644 \u0627\u0644\u0645\u062d\u0644\u064a.', 'warn');
        }
      }, 900);
      return;
    } catch (err) {
      showToast(err.message, 'warn');
      return;
    }
  }

  startMockRun(wizardState, subject);
  showToast('\u0627\u0644\u0645\u0634\u063a\u0644 \u0627\u0644\u0645\u062d\u0644\u064a \u063a\u064a\u0631 \u0634\u063a\u0627\u0644 \u2014 \u062a\u0645 \u0627\u0644\u062a\u0634\u063a\u064a\u0644 \u0628\u0648\u0636\u0639 \u0627\u0644\u0645\u062d\u0627\u0643\u0627\u0629.', 'info');
  renderStatusUI(getMockStatus(0));
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    renderStatusUI(getMockStatus(getLastSeq()));
  }, 800);
}

export async function cancelSession() {
  if (useLocalRunner && activeRunId) {
    await apiStopRun(activeRunId).catch(() => {});
    const st = await apiGetStatus(activeRunId, getLastSeq()).catch(() => ({ state: 'stopped', phase: '\u062a\u0645 \u0627\u0644\u0625\u064a\u0642\u0627\u0641', activity: '\u062a\u0645 \u0627\u0644\u0625\u064a\u0642\u0627\u0641.', progress: 0, logs: [] }));
    renderStatusUI(st);
  } else {
    stopMockRun(false);
    renderStatusUI(getMockStatus(getLastSeq()));
  }
  showToast('\u062a\u0645 \u0625\u064a\u0642\u0627\u0641 \u0627\u0644\u062c\u0644\u0633\u0629 \u064a\u062f\u0648\u064a\u064b\u0627.', 'warn');
}

export async function initSessionControls() {
  document.getElementById('stopRunBtn')?.addEventListener('click', cancelSession);
  const health = await checkRunnerHealth();
  const qBadge = document.querySelector('.monitor-top-grid article:nth-child(2) .badge-muted');
  if (qBadge) {
    qBadge.textContent = health.online ? `Runner \u0645\u062a\u0635\u0644 (${health.info.mode})` : '\u0648\u0636\u0639 \u0627\u0644\u0645\u062d\u0627\u0643\u0627\u0629';
  }
}
