import { getState, setState } from './state.js';
import { filterSubjects, getSubjectById } from './subjects.js';
import { validateStep, isWizardComplete } from './validators.js';

export function initWizard({ onReadySubmit }) {
  const form = document.getElementById('wizardForm');
  const prevBtn = document.getElementById('prevStepBtn');
  const nextBtn = document.getElementById('nextStepBtn');
  const startBtn = document.getElementById('startRunBtn');
  const togglePwdBtn = document.getElementById('togglePasswordBtn');
  const passwordInput = document.getElementById('passwordInput');
  const usernameInput = document.getElementById('usernameInput');
  const loginUrlInput = document.getElementById('loginUrlInput');
  const targetUrlInput = document.getElementById('targetUrlInput');
  const maxStepsInput = document.getElementById('maxStepsInput');
  const skipOverlaysInput = document.getElementById('skipOverlaysInput');

  function clearErrors() {
    document.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
    });
  }

  function showErrors(errors) {
    clearErrors();
    Object.entries(errors).forEach(([key, msg]) => {
      const target = document.getElementById(`err-${key}`);
      if (target) target.textContent = msg;
    });
  }

  function renderSubjects() {
    const state = getState();
    const container = document.getElementById('subjectsContainer');
    const items = filterSubjects(state.year, state.track);

    if (!items.length) {
      container.innerHTML = '<p class="muted-text">لا توجد مواد متاحة لهذا الاختيار.</p>';
      return;
    }

    container.innerHTML = items
      .map(
        (sub) => `
        <div class="subject-item ${state.subjectId === sub.id ? 'selected' : ''}" data-subject-id="${sub.id}" tabindex="0" role="button">
          <div class="subject-info">
            <strong>${sub.title}</strong>
            <small>${sub.sub}</small>
          </div>
          <span class="platform-tag">${sub.platform}</span>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('.subject-item').forEach((card) => {
      const selectHandler = () => {
        const id = card.dataset.subjectId;
        const subject = getSubjectById(id);
        if (!subject) return;

        setState({
          subjectId: subject.id,
          loginUrl: subject.loginUrl,
          targetUrl: subject.targetUrl
        });

        loginUrlInput.value = subject.loginUrl;
        targetUrlInput.value = subject.targetUrl;
        clearErrors();
        renderSubjects();
        updateControls();
      };

      card.addEventListener('click', selectHandler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectHandler();
        }
      });
    });
  }

  function updateControls() {
    const state = getState();
    const step = state.currentStep;

    document.querySelectorAll('.wizard-step').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.step) === step);
    });

    document.querySelectorAll('.step-dot').forEach((dot) => {
      const dotStep = Number(dot.dataset.stepBtn);
      dot.classList.toggle('active', dotStep === step);
      dot.classList.toggle('completed', dotStep < step);
    });

    prevBtn.hidden = step === 1;
    nextBtn.hidden = step === 4;
    startBtn.hidden = step !== 4;
    startBtn.disabled = !isWizardComplete(state);
  }

  function goToStep(targetStep) {
    setState({ currentStep: targetStep });
    clearErrors();
    if (targetStep === 4) renderSubjects();
    updateControls();
  }

  form.querySelectorAll('input[name="year"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      setState({ year: e.target.value, subjectId: '' });
      clearErrors();
    });
  });

  form.querySelectorAll('input[name="track"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      setState({ track: e.target.value, subjectId: '' });
      clearErrors();
    });
  });

  usernameInput.addEventListener('input', (e) => {
    setState({ username: e.target.value });
  });

  passwordInput.addEventListener('input', (e) => {
    setState({ password: e.target.value });
  });

  loginUrlInput.addEventListener('input', (e) => {
    setState({ loginUrl: e.target.value });
    updateControls();
  });

  targetUrlInput.addEventListener('input', (e) => {
    setState({ targetUrl: e.target.value });
    updateControls();
  });

  maxStepsInput.addEventListener('input', (e) => {
    setState({ maxSteps: Number(e.target.value) || 50 });
  });

  skipOverlaysInput.addEventListener('change', (e) => {
    setState({ skipOverlays: e.target.checked });
  });

  togglePwdBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePwdBtn.textContent = isHidden ? 'إخفاء' : 'إظهار';
  });

  nextBtn.addEventListener('click', () => {
    const state = getState();
    const check = validateStep(state.currentStep, state);
    if (!check.valid) {
      showErrors(check.errors);
      return;
    }
    goToStep(state.currentStep + 1);
  });

  prevBtn.addEventListener('click', () => {
    const state = getState();
    if (state.currentStep > 1) {
      goToStep(state.currentStep - 1);
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const state = getState();
    const check = validateStep(4, state);
    if (!check.valid) {
      showErrors(check.errors);
      return;
    }
    onReadySubmit(state);
  });

  updateControls();
}
