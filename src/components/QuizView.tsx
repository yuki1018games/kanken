import { useEffect, useRef, useState } from 'react';
import { Bookmark, CheckCircle2, XCircle } from 'lucide-react';
import { CATEGORIES } from '../data/questions';
import type { ActiveQuiz } from '../types';
import { KanaKeyboard, modifyLastKana } from './KanaKeyboard';
import { PromptText } from './PromptText';

interface QuizViewProps {
  quiz: ActiveQuiz;
  bookmarks: string[];
  onSelectChoice: (option: string) => void;
  onInputChange: (value: string) => void;
  onSubmitAnswer: () => void;
  onMove: (delta: number) => void;
  onFinish: () => void;
  onAbort: () => void;
  onToggleBookmark: (qId: string) => void;
}

export function QuizView({
  quiz,
  bookmarks,
  onSelectChoice,
  onInputChange,
  onSubmitAnswer,
  onMove,
  onFinish,
  onAbort,
  onToggleBookmark,
}: QuizViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [abortArmed, setAbortArmed] = useState(false);

  const q = quiz.questions[quiz.index];
  const total = quiz.questions.length;
  const catObj = CATEGORIES.find((c) => c.id === q.cat);
  const userAns = quiz.answers[q.id] || '';
  const isChecked = quiz.checked[q.id] !== undefined;
  const isCorrect = quiz.checked[q.id];
  const isBookmarked = bookmarks.includes(q.id);
  const isLast = quiz.index === total - 1;
  const useDirectInput =
    q.type === 'input_kana' || (q.type === 'kakitori' && quiz.kakitoriMode === 'input');
  const isYomi = q.type === 'input_kana';

  const checkedCount = quiz.questions.filter((item) => quiz.checked[item.id] !== undefined).length;
  const correctCount = quiz.questions.filter((item) => quiz.checked[item.id] === true).length;
  const answeredCount = quiz.questions.filter((item) => Boolean((quiz.answers[item.id] || '').trim())).length;

  useEffect(() => {
    if (useDirectInput && !isChecked) {
      inputRef.current?.focus();
    }
  }, [q.id, useDirectInput, isChecked]);

  // Keyboard shortcuts: 1-5 for choices, Arrow keys / Enter when checked
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (!useDirectInput && !isChecked && !inInput) {
        const opts = quiz.choicesMap[q.id] || q.choices;
        const digit = Number(e.key);
        if (digit >= 1 && digit <= opts.length) {
          e.preventDefault();
          onSelectChoice(opts[digit - 1]);
          return;
        }
      }

      if (e.key === 'Enter' && !e.isComposing && !inInput && isChecked) {
        e.preventDefault();
        if (isLast) onFinish();
        else onMove(1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quiz, q, useDirectInput, isChecked, isLast, onSelectChoice, onFinish, onMove]);

  function handleAbortClick() {
    if (!abortArmed) {
      setAbortArmed(true);
      window.setTimeout(() => setAbortArmed(false), 3000);
      return;
    }
    setAbortArmed(false);
    onAbort();
  }

  function handleDirectKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (quiz.gradingMode === 'instant') {
        if (isChecked) {
          if (isLast) onFinish();
          else onMove(1);
        } else if (userAns.trim()) {
          onSubmitAnswer();
        }
      } else if (!isLast) {
        onMove(1);
      }
    }
  }

  const opts = quiz.choicesMap[q.id] || q.choices;
  const isStack = q.cat === 'jukugo' || (q.cat === 'yoji' && opts.some((o) => o.length > 10));

  return (
    <section className="space-y-6" aria-live="polite">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-[var(--color-ink-muted)] font-mono-num">
          <span>
            第 {quiz.index + 1} 問 / {total} 問
          </span>
          <span>
            {quiz.gradingMode === 'instant'
              ? `現在の正解数: ${correctCount} / ${checkedCount} 問`
              : `解答済み: ${answeredCount} / ${total} 問`}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--color-clay)]">
          <div
            className="h-full bg-[var(--color-moss)] transition-[transform] duration-200 origin-left"
            style={{ transform: `scaleX(${(quiz.index + 1) / total})` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <article className="space-y-6 rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-clay-low)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-headline text-[0.9375rem] font-semibold text-[var(--color-moss)]">
              {catObj ? catObj.name : q.cat}
            </span>
            <span aria-hidden="true" className="text-[var(--color-rule)]">
              ·
            </span>
            <span className="font-mono-num text-xs text-[var(--color-ink-muted)]">{q.id}</span>
            {q.grade && (
              <>
                <span aria-hidden="true" className="text-[var(--color-rule)]">
                  ·
                </span>
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                  {q.grade}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(q.id)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBookmarked
                ? 'border-[var(--color-vermilion)] bg-[var(--color-error-bg)] text-[var(--color-vermilion)]'
                : 'border-[var(--color-rule)] bg-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-sumi)] hover:text-[var(--color-sumi)]'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
            {isBookmarked ? '要復習に登録済み' : '要復習に追加'}
          </button>
        </div>

        <p className="text-sm text-[var(--color-ink-muted)]">
          {catObj ? catObj.instruction : ''}
        </p>

        {/* Prompt */}
        <div>
          {q.cat === 'bushu' || q.cat === 'jukugo' ? (
            <div className="inline-block rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-washi)] px-8 py-5 font-headline text-[clamp(2.5rem,2rem+2vw,3.5rem)] font-semibold leading-none text-[var(--color-sumi)]">
              {q.prompt}
            </div>
          ) : (
            <p className="font-headline text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] leading-[1.75] text-[var(--color-sumi)]">
              <PromptText text={q.prompt} category={q.cat} />
            </p>
          )}
        </div>

        {/* Direct Input */}
        {useDirectInput ? (
          <div className="space-y-4">
            <div className="max-w-md space-y-1.5">
              <label
                htmlFor="direct-answer-input"
                className="block text-xs font-bold text-[var(--color-sumi)]"
              >
                {isYomi ? '読み（ひらがなで入力）' : '書き取り（漢字で入力）'}
              </label>
              <input
                ref={inputRef}
                id="direct-answer-input"
                type="text"
                value={userAns}
                disabled={isChecked}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={handleDirectKeyDown}
                placeholder={isYomi ? '例：けんちょ（Enterで確定）' : '漢字に変換して入力'}
                autoComplete="off"
                className="min-h-[48px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-4 font-headline text-xl tracking-wide text-[var(--color-sumi)] disabled:opacity-65"
              />
            </div>

            {isYomi && !isChecked && (
              <KanaKeyboard
                onAppend={(ch) => {
                  onInputChange(userAns + ch);
                  inputRef.current?.focus();
                }}
                onModify={(kind) => {
                  onInputChange(modifyLastKana(userAns, kind));
                  inputRef.current?.focus();
                }}
                onBackspace={() => {
                  onInputChange(userAns.slice(0, -1));
                  inputRef.current?.focus();
                }}
                onClear={() => {
                  onInputChange('');
                  inputRef.current?.focus();
                }}
              />
            )}
          </div>
        ) : (
          <div className={isStack ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'}>
            {opts.map((opt, idx) => {
              let stateStyle =
                'border-[var(--color-rule)] bg-[var(--color-washi)] text-[var(--color-sumi)] hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay)]';
              if (isChecked) {
                if (opt === q.answer) {
                  stateStyle =
                    'border-[var(--color-moss)] bg-[var(--color-moss-bg)] text-[var(--color-sumi)] font-semibold';
                } else if (opt === userAns) {
                  stateStyle =
                    'border-[var(--color-error-ink)] bg-[var(--color-error-bg)] text-[var(--color-sumi)]';
                } else {
                  stateStyle =
                    'border-[var(--color-rule)] bg-[var(--color-washi)] text-[var(--color-ink-muted)] opacity-75';
                }
              } else if (opt === userAns) {
                stateStyle =
                  'border-[var(--color-sumi)] bg-[var(--color-clay-high)] text-[var(--color-sumi)] font-semibold';
              }

              return (
                <button
                  key={`${q.id}-${idx}`}
                  type="button"
                  disabled={isChecked}
                  onClick={() => onSelectChoice(opt)}
                  className={`flex min-h-[52px] items-center gap-3 rounded-[2px] border px-4 py-3 text-left text-base transition-colors cursor-pointer disabled:cursor-default ${stateStyle}`}
                >
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] text-xs font-semibold text-[var(--color-ink-muted)]">
                    {idx + 1}
                  </span>
                  <span className="flex-1 leading-snug">{opt}</span>
                  {isChecked && opt === q.answer && (
                    <span className="text-xs font-semibold text-[var(--color-moss)] whitespace-nowrap">
                      正答
                    </span>
                  )}
                  {isChecked && opt === userAns && opt !== q.answer && (
                    <span className="text-xs font-semibold text-[var(--color-error-ink)] whitespace-nowrap">
                      選択
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Instant Feedback */}
        {isChecked && (
          <div
            className={`space-y-2 rounded-[2px] border p-5 ${
              isCorrect
                ? 'border-[var(--color-moss)] bg-[var(--color-moss-bg)]'
                : 'border-[var(--color-error-ink)] bg-[var(--color-error-bg)]'
            }`}
          >
            <div
              className={`flex items-center gap-2 font-headline text-lg font-bold ${
                isCorrect ? 'text-[var(--color-moss)]' : 'text-[var(--color-error-ink)]'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0" />
              )}
              <span>{isCorrect ? '○ 正解' : '× 不正解'}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[0.9375rem]">
              <span>
                <strong>正答：</strong>
                <span className="font-headline font-bold">{q.answer}</span>
              </span>
              {!isCorrect && userAns && (
                <span className="text-[var(--color-ink-muted)]">
                  <strong>あなたの解答：</strong>
                  {userAns}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-[var(--color-sumi)]">{q.explanation}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={quiz.index === 0}
              onClick={() => onMove(-1)}
              className="min-h-[42px] rounded-[2px] border border-[var(--color-rule)] bg-transparent px-4 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-washi)] hover:text-[var(--color-sumi)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              前の問題
            </button>
            <button
              type="button"
              onClick={handleAbortClick}
              className={`min-h-[42px] rounded-[2px] border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                abortArmed
                  ? 'border-[var(--color-vermilion)] bg-[var(--color-error-bg)] text-[var(--color-vermilion)]'
                  : 'border-[var(--color-rule)] bg-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-sumi)] hover:bg-[var(--color-washi)] hover:text-[var(--color-sumi)]'
              }`}
            >
              {abortArmed ? 'もう一度押すと中断します' : 'テストを中断して戻る'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {quiz.gradingMode === 'instant' ? (
              <>
                {!isChecked && (
                  <button
                    type="button"
                    disabled={!userAns.trim()}
                    onClick={onSubmitAnswer}
                    className="min-h-[42px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-sumi)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-ink-muted)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    解答を確定する
                  </button>
                )}
                {isChecked && !isLast && (
                  <button
                    type="button"
                    onClick={() => onMove(1)}
                    className="min-h-[42px] rounded-[2px] border border-[var(--color-moss)] bg-[var(--color-moss)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-sumi)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    次の問題へ
                  </button>
                )}
                {isChecked && isLast && (
                  <button
                    type="button"
                    onClick={onFinish}
                    className="min-h-[42px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-sumi)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-ink-muted)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    採点結果を見る
                  </button>
                )}
              </>
            ) : isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="min-h-[42px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-sumi)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-ink-muted)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                採点結果を見る
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onMove(1)}
                className="min-h-[42px] rounded-[2px] border border-[var(--color-moss)] bg-[var(--color-moss)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-sumi)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                次の問題へ
              </button>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}
