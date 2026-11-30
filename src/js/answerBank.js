import { computeBankStats } from './stats.js';
import { showToast } from './notifications.js';

let allQuestions = [];
let currentPage = 1;
const PAGE_SIZE = 4;

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

function renderStats(list) {
  const s = computeBankStats(list);
  const elTotal = document.getElementById('statTotal');
  const elLevels = document.getElementById('statLevels');
  const elExams = document.getElementById('statExams');
  const elUnlocked = document.getElementById('statUnlocked');
  const badge = document.getElementById('bankCountBadge');
  if (elTotal) elTotal.textContent = s.total;
  if (elLevels) elLevels.textContent = s.levels;
  if (elExams) elExams.textContent = s.exams;
  if (elUnlocked) elUnlocked.textContent = s.unlocked;
  if (badge) badge.textContent = s.total;
}

function getFiltered() {
  const q = (document.getElementById('bankSearchInput')?.value || '').trim().toLowerCase();
  const subj = document.getElementById('bankSubjectFilter')?.value || 'all';
  const lvl = document.getElementById('bankLevelFilter')?.value || 'all';
  const typ = document.getElementById('bankTypeFilter')?.value || 'all';

  return allQuestions.filter((item) => {
    if (subj !== 'all' && item.subjectId !== subj) return false;
    if (lvl !== 'all' && String(item.level) !== lvl) return false;
    if (typ !== 'all' && item.type !== typ) return false;
    if (q) {
      const hay = `${item.question} ${item.locked ? '' : item.answer} ${item.subjectTitle}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderList() {
  const container = document.getElementById('bankListContainer');
  const pageInfo = document.getElementById('bankPageInfo');
  const prevBtn = document.getElementById('bankPrevBtn');
  const nextBtn = document.getElementById('bankNextBtn');
  if (!container) return;

  const filtered = getFiltered();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  if (pageInfo) pageInfo.textContent = `\u0635\u0641\u062d\u0629 ${currentPage} \u0645\u0646 ${totalPages} (${filtered.length} \u0633\u0624\u0627\u0644)`;
  if (prevBtn) prevBtn.disabled = currentPage <= 1;
  if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

  if (!pageItems.length) {
    container.innerHTML = '<div class="glass-card muted-text">\u0644\u0627 \u062aوجد \u0623سئلة \u0645طابقة \u0644لبحث \u0627لحالي.</div>';
    return;
  }

  container.innerHTML = pageItems.map((item) => {
    const typeLabel = item.type === 'exam' ? '\u0627ختبار' : '\u062fرس';
    const lockBadge = item.locked ? '<span class="badge-lock">\u0645قفل (\u0635لاحية \u0623على)</span>' : '';
    const answerBlock = item.locked
      ? '<span class="a-locked-msg">\u0647ذه \u0627لإجابة \u0645قيدة \u0644لحساب \u0627لعام (403).</span><button type="button" class="btn-outline-sm" disabled>\u0645قفل</button>'
      : `<code class="a-code">${item.answer}</code><button type="button" class="btn-outline-sm copy-ans-btn" data-id="${item.id}">\u0646سخ \u0627لإجابة</button>`;

    return `
      <article class="q-card ${item.locked ? 'is-locked' : ''}">
        <div class="q-meta">
          <div class="q-badges">
            <span class="platform-tag">${item.subjectTitle}</span>
            <span class="badge-muted">\u0627لمستوى ${item.level}</span>
            <span class="badge-muted">${typeLabel}</span>
          </div>
          ${lockBadge}
        </div>
        <p class="q-text">${item.question}</p>
        <div class="a-box">${answerBlock}</div>
      </article>
    `;
  }).join('');

  container.querySelectorAll('.copy-ans-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const found = allQuestions.find((x) => x.id === btn.dataset.id);
      if (!found || found.locked) return;
      const ok = await copyText(found.answer);
      if (ok) showToast('\u062aم \u0646سخ \u0627لإجابة \u0625لى \u0627لحافظة!', 'success');
    });
  });
}

function populateSubjectFilter() {
  const sel = document.getElementById('bankSubjectFilter');
  if (!sel) return;
  const map = new Map();
  allQuestions.forEach((q) => map.set(q.subjectId, q.subjectTitle));
  map.forEach((title, id) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = title;
    sel.appendChild(opt);
  });
}

function initTabs() {
  const runTab = document.getElementById('tab-run');
  const bankTab = document.getElementById('tab-bank');
  const btns = document.querySelectorAll('.tab-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      btns.forEach((b) => b.classList.toggle('active', b === btn));
      if (runTab) runTab.hidden = target !== 'run';
      if (bankTab) bankTab.hidden = target !== 'bank';
    });
  });
}

export async function initAnswerBank() {
  initTabs();
  try {
    const res = await fetch('./src/data/answer-bank.sample.json');
    const data = await res.json();
    allQuestions = Array.isArray(data.questions) ? data.questions : [];
  } catch {
    allQuestions = [];
  }

  renderStats(allQuestions);
  populateSubjectFilter();
  renderList();

  ['bankSearchInput', 'bankSubjectFilter', 'bankLevelFilter', 'bankTypeFilter'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => { currentPage = 1; renderList(); });
      el.addEventListener('change', () => { currentPage = 1; renderList(); });
    }
  });

  document.getElementById('bankPrevBtn')?.addEventListener('click', () => {
    if (currentPage > 1) { currentPage -= 1; renderList(); }
  });
  document.getElementById('bankNextBtn')?.addEventListener('click', () => {
    currentPage += 1; renderList();
  });
}
