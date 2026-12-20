const COUNTDOWN_PHRASES = [
  "Daar gaan we!",
  "Klaar voor de start?",
  "Ogen op het scherm!",
  "Denk snel!",
  "Wie weet het?",
  "Laat maar zien!",
  "Tijd om te scoren!",
  "Hou je vast!",
  "Volgende ronde!",
  "Spannend moment!",
  "Klaar... af!",
  "Nu jij!",
];

const ANSWERED_PHRASES = [
  "Antwoord binnen!",
  "Genoteerd!",
  "Staat erin!",
  "Keuze gemaakt!",
  "Ingeleverd!",
];

const WAITING_PHRASES = [
  "Wacht tot de host de tussenstand toont.",
  "Even geduld, de uitslag komt zo.",
  "De host laat zo de stand zien.",
  "Nog heel even, dan zie je of het goed was.",
];

function pick(list: string[], seed: number) {
  return list[Math.abs(seed) % list.length];
}

export function countdownPhrase(questionIndex: number) {
  return pick(COUNTDOWN_PHRASES, questionIndex);
}

export function answeredPhrase(questionIndex: number) {
  return pick(ANSWERED_PHRASES, questionIndex);
}

export function waitingPhrase(questionIndex: number) {
  return pick(WAITING_PHRASES, questionIndex);
}

export const BONUS_INTRO_TITLE = "Bonusronde!";
export const BONUS_INTRO_LINE = "De laatste vragen zijn extra lekker: goed antwoord, dubbele punten.";
export const BONUS_BADGE = "Bonus · dubbele punten";
