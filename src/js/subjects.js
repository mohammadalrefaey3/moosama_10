const FALLBACK_SUBJECTS = [
  { id: 'java1', year: '1', track: 'general', title: 'برمجة جافا - أولى ثانوي', sub: 'عربي', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/java1', enabled: true },
  { id: 'java1_en', year: '1', track: 'en', title: 'Java Programming - Grade 10', sub: 'English Track', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/java1-en', enabled: true },
  { id: 'finance', year: '2', track: 'general', title: 'الثقافة المالية - تانية ثانوي', sub: 'عربي', platform: 'SPX', loginUrl: 'https://example.edu/spx/login', targetUrl: 'https://example.edu/spx/finance', enabled: true },
  { id: 'finance_en', year: '2', track: 'en', title: 'Financial Literacy - Grade 11', sub: 'English Track', platform: 'SPX', loginUrl: 'https://example.edu/spx/login', targetUrl: 'https://example.edu/spx/finance-en', enabled: true },
  { id: 'java2', year: '2', track: 'general', title: 'برمجة جافا - تانية ثانوي', sub: 'عربي', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/java2', enabled: true },
  { id: 'java2_en', year: '2', track: 'en', title: 'Java Programming - Grade 11', sub: 'English Track', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/java2-en', enabled: true },
  { id: 'python2', year: '2', track: 'general', title: 'برمجة بايثون - تانية ثانوي', sub: 'عربي', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/python2', enabled: true },
  { id: 'python2_en', year: '2', track: 'en', title: 'Python Programming - Grade 11', sub: 'English Track', platform: 'Qureo', loginUrl: 'https://example.edu/login', targetUrl: 'https://example.edu/courses/python2-en', enabled: true }
];

let cachedSubjects = [];

export async function loadSubjects() {
  try {
    const res = await fetch('./src/data/subjects.json');
    if (!res.ok) throw new Error('Failed to load subjects.json');
    const data = await res.json();
    cachedSubjects = Array.isArray(data.subjects) ? data.subjects : FALLBACK_SUBJECTS;
  } catch {
    cachedSubjects = FALLBACK_SUBJECTS;
  }
  return cachedSubjects;
}

export function filterSubjects(year, track) {
  return cachedSubjects.filter(
    (item) => item.enabled && item.year === year && item.track === track
  );
}

export function getSubjectById(id) {
  return cachedSubjects.find((item) => item.id === id) || null;
}
