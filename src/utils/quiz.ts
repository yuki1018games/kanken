import type { AppState, CategoryId, Question } from '../types';

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeHiragana(str: string): string {
  if (!str) return '';
  return str
    .trim()
    .replace(/[\s\u3000]/g, '')
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export function normalizeKanjiAnswer(str: string): string {
  if (!str) return '';
  return str.trim().replace(/[\s\u3000]/g, '');
}

export function checkQuestionCorrect(q: Question, rawUserAns: string): boolean {
  if (!rawUserAns) return false;
  if (q.type === 'input_kana') {
    return normalizeHiragana(rawUserAns) === normalizeHiragana(q.answer);
  }
  if (q.type === 'kakitori') {
    return normalizeKanjiAnswer(rawUserAns) === normalizeKanjiAnswer(q.answer);
  }
  return rawUserAns === q.answer;
}

export function getMissedIds(state: AppState): string[] {
  const set = new Set<string>(state.bookmarks || []);
  Object.keys(state.statsByQId).forEach((qid) => {
    const st = state.statsByQId[qid];
    if (st && st.attempts > 0 && st.lastCorrect === false) {
      set.add(qid);
    }
  });
  return Array.from(set);
}

export interface PromptPart {
  text: string;
  highlighted: boolean;
}

export function splitPromptParts(text: string): PromptPart[] {
  const parts: PromptPart[] = [];
  const regex = /【(.+?)】/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), highlighted: false });
    }
    parts.push({ text: match[1], highlighted: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), highlighted: false });
  }

  return parts.length > 0 ? parts : [{ text, highlighted: false }];
}

export function formatCategoryStats(
  catId: CategoryId,
  questions: Question[],
  statsByQId: AppState['statsByQId']
) {
  let attempts = 0;
  let correct = 0;
  let mastered = 0;
  const catQuestions = questions.filter((q) => q.cat === catId);

  for (const q of catQuestions) {
    const st = statsByQId[q.id];
    if (st && st.attempts > 0) {
      attempts += st.attempts;
      correct += st.correct;
      if (st.lastCorrect) mastered++;
    }
  }

  const rate = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
  return {
    total: catQuestions.length,
    attempts,
    correct,
    mastered,
    rate,
  };
}
