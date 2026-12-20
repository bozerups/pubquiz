"use client";

import { AnswerShape } from "@/components/AnswerShape";
import { FitText } from "@/components/FitText";
import { ANSWER_STYLES, type PublicAnswer } from "@/lib/types";

type PlayerAnswerGridProps = {
  answers: PublicAnswer[];
  selectedAnswerId?: string | null;
  locked?: boolean;
  showCorrect?: boolean;
  compact?: boolean;
  onPick?: (answerId: string) => void;
};

export function PlayerAnswerGrid({
  answers,
  selectedAnswerId = null,
  locked = false,
  showCorrect = false,
  compact = false,
  onPick,
}: PlayerAnswerGridProps) {
  return (
    <div
      className={
        compact
          ? "grid grid-cols-1 gap-2"
          : "grid min-h-0 flex-1 grid-cols-2 gap-3"
      }
    >
      {answers.map((answer, index) => {
        const style = ANSWER_STYLES[index];
        const selected = Boolean(selectedAnswerId) && answer.id === selectedAnswerId;
        const correct = showCorrect && Boolean(answer.correct);
        const dimmed = locked && Boolean(selectedAnswerId) && !selected && !correct;
        const className = [
          "answer-tile flex min-h-0 overflow-hidden rounded-2xl font-black",
          compact
            ? "answer-tile-compact items-center gap-3 px-3 py-2 text-base"
            : "flex-col items-center justify-center gap-2 p-3 text-base sm:gap-3 sm:p-4 sm:text-lg",
          selected ? "answer-selected" : "",
          dimmed ? "answer-dimmed" : "",
          correct ? "answer-correct" : "",
          showCorrect && !correct && !selected ? "answer-wrong" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const badges =
          selected || correct ? (
            <span className={`flex shrink-0 flex-wrap gap-1 ${compact ? "" : "justify-center"}`}>
              {selected ? <span className="answer-selected-badge">Jouw keuze</span> : null}
              {correct ? <span className="answer-correct-badge">Juist</span> : null}
            </span>
          ) : null;

        const content = compact ? (
          <>
            <AnswerShape shape={style.shape} />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <FitText
                as="span"
                text={answer.text}
                maxLines={3}
                minPx={11}
                className="answer-copy text-left text-base font-black leading-tight"
              />
              {badges}
            </span>
          </>
        ) : (
          <>
            <AnswerShape shape={style.shape} />
            <FitText
              as="span"
              text={answer.text}
              maxLines={4}
              minPx={11}
              className="answer-copy w-full text-center text-base font-black leading-tight sm:text-lg"
            />
            {badges}
          </>
        );

        if (locked || !onPick) {
          return (
            <div
              key={answer.id}
              data-answer={index}
              data-selected={selected ? "true" : undefined}
              aria-current={selected ? "true" : undefined}
              className={className}
            >
              {content}
            </div>
          );
        }

        return (
          <button
            key={answer.id}
            type="button"
            data-answer={index}
            onClick={() => onPick(answer.id)}
            className={`${className} touch-manipulation`}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
