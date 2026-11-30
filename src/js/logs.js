let lastSeq = 0;

export function resetLogs(initialMsg) {
  lastSeq = 0;
  const box = document.getElementById('logBox');
  if (!box) return;
  box.innerHTML = '';
  if (initialMsg) {
    appendLogLine({ seq: 0, text: initialMsg, level: 'muted' });
  }
}

export function appendLogLine(entry) {
  const box = document.getElementById('logBox');
  const autoScroll = document.getElementById('autoScrollCheck');
  if (!box) return;

  const line = document.createElement('div');
  line.className = `log-line ${entry.level ? 'log-' + entry.level : ''}`;
  line.textContent = entry.text;
  box.appendChild(line);

  if (!autoScroll || autoScroll.checked) {
    box.scrollTop = box.scrollHeight;
  }
}

export function syncLogs(entries) {
  entries.forEach((item) => {
    if (item.seq > lastSeq) {
      lastSeq = item.seq;
      appendLogLine(item);
    }
  });
  return lastSeq;
}

export function getLastSeq() {
  return lastSeq;
}

export function initLogControls() {
  const clearBtn = document.getElementById('clearLogsBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const box = document.getElementById('logBox');
      if (box) box.innerHTML = '<div class="log-line log-muted">[النظام] تم مسح العرض المحلي للسجل.</div>';
    });
  }
}
