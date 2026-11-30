let timer = null;
let job = null;

function buildPreviewSvg(stepTitle, url, progress, stepCount) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
    <rect width="800" height="420" fill="#0b0e1a"/>
    <rect x="0" y="0" width="800" height="44" fill="#15192b"/>
    <circle cx="24" cy="22" r="6" fill="#ef4444"/>
    <circle cx="44" cy="22" r="6" fill="#f59e0b"/>
    <circle cx="64" cy="22" r="6" fill="#10b981"/>
    <rect x="92" y="10" width="680" height="24" rx="6" fill="#090b14"/>
    <text x="108" y="26" fill="#9ca3af" font-family="monospace" font-size="12">${url}</text>
    <rect x="36" y="72" width="728" height="310" rx="14" fill="#111526" stroke="#262c45"/>
    <text x="740" y="120" text-anchor="end" fill="#c4b5fd" font-family="sans-serif" font-size="20" font-weight="bold">جلسة متصفح آلية (محاكاة آمنة)</text>
    <text x="740" y="162" text-anchor="end" fill="#f3f4f6" font-family="sans-serif" font-size="16">${stepTitle}</text>
    <text x="740" y="202" text-anchor="end" fill="#10b981" font-family="sans-serif" font-size="14">الخطوات المنفذة: ${stepCount} | نسبة الإنجاز: ${progress}%</text>
    <rect x="60" y="245" width="680" height="14" rx="7" fill="#1f253d"/>
    <rect x="60" y="245" width="${Math.round(6.8 * progress)}" height="14" rx="7" fill="#8b5cf6"/>
    <text x="740" y="345" text-anchor="end" fill="#6b7280" font-family="monospace" font-size="12">Mock Worker • No credentials stored on disk</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function startMockRun(config, subject) {
  stopMockRun(true);

  const phases = [
    { progress: 12, phase: 'تهيئة المتصفح', url: config.loginUrl, activity: 'تشغيل متصفح معزول وتجهيز الجلسة...', log: '[1/7] تم فتح جلسة متصفح آلية بنجاح.' },
    { progress: 26, phase: 'تسجيل الدخول', url: config.loginUrl, activity: `إدخال بيانات المستخدم (${config.username})...`, log: `[2/7] جارٍ تسجيل الدخول بالحساب: ${config.username}` },
    { progress: 42, phase: 'فتح المقرر', url: config.targetUrl, activity: `الانتقال إلى: ${subject.title}`, log: `[3/7] تم الدخول بنجاح وفتح صفحة ${subject.title}.` },
    { progress: 58, phase: 'تخطي النوافذ', url: config.targetUrl, activity: config.skipOverlays ? 'فحص وتخطي النوافذ المنبثقة...' : 'تجاوز فحص النوافذ...', log: config.skipOverlays ? '[4/7] تم تخطي الإرشادات المنبثقة بنجاح.' : '[4/7] تم الإبقاء على النوافذ الافتراضية.' },
    { progress: 74, phase: 'مطابقة الأسئلة', url: config.targetUrl + '/lesson-1', activity: 'مطابقة الأسئلة مع قاعدة الإجابات المحلية...', log: '[5/7] تمت مطابقة 8 أسئلة من قاعدة الإجابات بنسبة دقة عالية.' },
    { progress: 90, phase: 'التحقق والحفظ', url: config.targetUrl + '/quiz', activity: 'إرسال الإجابات والتحقق من اكتمال النشاط...', log: '[6/7] تم تأكيد حفظ الإجابات والانتقال للنشاط التالي.' },
    { progress: 100, phase: 'اكتملت الجلسة', url: config.targetUrl, activity: 'تم إنهاء جميع الخطوات بنجاح ومسح بيانات الجلسة.', log: '[7/7] اكتملت الجلسة بنجاح! تم مسح كلمة المرور من الذاكرة.' }
  ];

  let idx = 0;
  job = {
    state: 'starting',
    phase: 'جارٍ بدء المتصفح',
    url: config.loginUrl,
    activity: 'حجز مكان في الطابور المحلي...',
    progress: 5,
    logs: [{ seq: 1, text: `[النظام] تم بدء جلسة جديدة للمادة: ${subject.title} (الحد الأقصى: ${config.maxSteps} خطوة)`, level: 'info' }],
    previewVersion: 1,
    previewUrl: buildPreviewSvg('جارٍ تهيئة بيئة التشغيل...', config.loginUrl, 5, 0)
  };

  timer = setInterval(() => {
    if (!job) return;
    if (idx >= phases.length) {
      clearInterval(timer);
      timer = null;
      return;
    }
    const step = phases[idx];
    const seq = job.logs.length + 1;
    job.state = idx === phases.length - 1 ? 'done' : 'running';
    job.phase = step.phase;
    job.url = step.url;
    job.activity = step.activity;
    job.progress = step.progress;
    job.logs.push({ seq, text: step.log, level: idx === phases.length - 1 ? 'success' : 'info' });
    job.previewVersion += 1;
    job.previewUrl = buildPreviewSvg(step.activity, step.url, step.progress, idx + 1);
    idx += 1;
  }, 1600);

  return { ok: true };
}

export function stopMockRun(silent = false) {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (job && !silent && (job.state === 'starting' || job.state === 'running')) {
    job.state = 'stopped';
    job.phase = 'تم الإيقاف';
    job.activity = 'تم إيقاف الجلسة يدويًا بواسطة المستخدم.';
    job.logs.push({
      seq: job.logs.length + 1,
      text: '[إيقاف] تم إيقاف الجلسة فورًا وتنظيف الذاكرة المؤقتة.',
      level: 'warn'
    });
  }
}

export function getMockStatus(since = 0) {
  if (!job) {
    return { state: 'idle', phase: 'في انتظار الإعداد', url: '-', activity: 'أكمل معالج الخطوات للبدء.', progress: 0, logs: [], previewVersion: 0, previewUrl: '' };
  }
  return {
    ...job,
    logs: job.logs.filter((l) => l.seq > since)
  };
}
