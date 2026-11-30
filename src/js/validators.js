function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateStep(step, state) {
  const errors = {};

  if (step === 1) {
    if (!state.year) errors.year = 'يرجى اختيار السنة الدراسية أولًا.';
  }

  if (step === 2) {
    if (!state.track) errors.track = 'يرجى اختيار نوع المنهج (عام أو لغات).';
  }

  if (step === 3) {
    if (!state.username || state.username.trim().length < 3) {
      errors.username = 'أدخل اسم مستخدم صحيح (3 أحرف على الأقل).';
    }
    if (!state.password || state.password.length < 4) {
      errors.password = 'أدخل كلمة مرور لا تقل عن 4 أحرف.';
    }
  }

  if (step === 4) {
    if (!state.subjectId) {
      errors.subject = 'يرجى اختيار المادة قبل بدء الحل.';
    }
    if (!isValidHttpUrl(state.loginUrl)) {
      errors.loginUrl = 'رابط تسجيل الدخول غير صالح.';
    }
    if (!isValidHttpUrl(state.targetUrl)) {
      errors.targetUrl = 'رابط الهدف غير صالح.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

export function isWizardComplete(state) {
  return (
    validateStep(1, state).valid &&
    validateStep(2, state).valid &&
    validateStep(3, state).valid &&
    validateStep(4, state).valid
  );
}
