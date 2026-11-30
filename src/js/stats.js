export function computeBankStats(questions) {
  const levels = new Set(questions.map((q) => q.level));
  const exams = questions.filter((q) => q.type === 'exam').length;
  const unlocked = questions.filter((q) => !q.locked).length;
  return {
    total: questions.length,
    levels: levels.size,
    exams,
    unlocked
  };
}
