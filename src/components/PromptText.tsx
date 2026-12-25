import type { CategoryId } from '../types';
import { splitPromptParts } from '../utils/quiz';

interface PromptTextProps {
  text: string;
  category: CategoryId;
}

export function PromptText({ text, category }: PromptTextProps) {
  const parts = splitPromptParts(text);
  const highlightClass = category === 'yomi' ? 'target-mark' : 'target-kata';

  return (
    <>
      {parts.map((part, idx) =>
        part.highlighted ? (
          <span key={idx} className={highlightClass}>
            {part.text}
          </span>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  );
}
