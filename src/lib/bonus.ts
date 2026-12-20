export const BONUS_MULTIPLIER = 2;

export function bonusQuestionCount(total: number) {
  if (total <= 0) return 0;
  return Math.max(1, Math.round(total * 0.2));
}

export function isBonusQuestion(index: number, total: number) {
  return index >= total - bonusQuestionCount(total);
}

export function isFirstBonusQuestion(index: number, total: number) {
  return index === total - bonusQuestionCount(total);
}
