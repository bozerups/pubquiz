import type { Quiz, QuizQuestion } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Ongeldig veld: ${field}`);
  }
  return value.trim();
}

function parseQuestion(raw: unknown, index: number, defaultTimeLimit: number): QuizQuestion {
  if (!isRecord(raw)) {
    throw new Error(`Vraag ${index + 1} is ongeldig`);
  }

  const answersRaw = raw.answers;
  if (!Array.isArray(answersRaw) || answersRaw.length < 2 || answersRaw.length > 4) {
    throw new Error(`Vraag ${index + 1} moet 2 tot 4 antwoorden hebben`);
  }

  const answers = answersRaw.map((answer, answerIndex) => {
    if (!isRecord(answer)) {
      throw new Error(`Antwoord ${answerIndex + 1} van vraag ${index + 1} is ongeldig`);
    }
    return {
      id: typeof answer.id === "string" && answer.id ? answer.id : `q${index + 1}-a${answerIndex + 1}`,
      text: asString(answer.text, `vraag ${index + 1} antwoord ${answerIndex + 1}`),
      correct: Boolean(answer.correct),
    };
  });

  const correctCount = answers.filter((answer) => answer.correct).length;
  if (correctCount !== 1) {
    throw new Error(`Vraag ${index + 1} moet precies één goed antwoord hebben`);
  }

  const timeLimit =
    typeof raw.timeLimit === "number" && raw.timeLimit > 0 ? raw.timeLimit : defaultTimeLimit;

  const explanation =
    typeof raw.explanation === "string" && raw.explanation.trim()
      ? raw.explanation.trim()
      : undefined;

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : `q${index + 1}`,
    category: typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "Quiz",
    question: asString(raw.question, `vraag ${index + 1}`),
    timeLimit,
    explanation,
    answers,
  };
}

export function parseQuiz(raw: unknown): Quiz {
  if (!isRecord(raw)) {
    throw new Error("JSON moet een object zijn");
  }

  const defaultTimeLimit =
    typeof raw.defaultTimeLimit === "number" && raw.defaultTimeLimit > 0
      ? raw.defaultTimeLimit
      : 20;

  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error("De quiz heeft geen vragen");
  }

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : "custom-quiz",
    title: asString(raw.title, "title"),
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle : undefined,
    language: typeof raw.language === "string" ? raw.language : "nl",
    defaultTimeLimit,
    questions: raw.questions.map((question, index) =>
      parseQuestion(question, index, defaultTimeLimit),
    ),
  };
}

export function parseQuizJson(text: string): Quiz {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Dit is geen geldige JSON");
  }
  return parseQuiz(raw);
}
