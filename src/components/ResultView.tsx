import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { CATEGORIES, QUESTION_POOL } from '../data/pool';
import type { CategoryId, QuizResult } from '../types';
import { PromptText } from './PromptText';

interface ResultViewProps {
  result: QuizResult;
  onRetryWrong: () => void;
  onNewTest: () => void;
}

type ResultFilter = 'all' | 'ng' | 'ok';

export function ResultView({ result, onRetryWrong, onNewTest }: ResultViewProps) {
  const [filter, setFilter] = useState<ResultFilter>('all');

  const questionMap = useMemo(
    () => new Map(QUESTION_POOL.map((q) => [q.id, q])),
    []
  );

  const total = result.items.length;
  const correct = result.items.filter((i) => i.isCorrect).length;
  const wrongCount = total - correct;
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = rate >= 70;

  const breakdown = useMemo(() => {
    const map = new Map<CategoryId, { total: number; correct: number }>();
    for (const item of result.items) {
      const q = questionMap.get(item.qId);
      if (!q) continue;
      const entry = map.get(q.cat) || { total: 0, correct: 0 };
      entry.total += 1;
      if (item.isCorrect) entry.correct += 1;
      map.set(q.cat, entry);
    }
    return CATEGORIES.filter((c) => map.has(c.id)).map((c) => {
      const st = map.get(c.id)!;
      return {
        category: c,
        total: st.total,
        correct: st.correct,
        rate: Math.round((st.correct / st.total) * 100),
      };
    });
  }, [result.items, questionMap]);

  const filteredItems = result.items.filter((it) => {
    if (filter === 'ok') return it.isCorrect;
    if (filter === 'ng') return !it.isCorrect;
    return true;
  });

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-4">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-[var(--color-sumi)]">
            演習結果・解答解説一覧
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            テスト結果と一問ごとの詳しい解説を確認できます。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={wrongCount === 0}
            onClick={onRetryWrong}
            className="min-h-[42px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-clay-low)] px-4 text-sm font-medium text-[var(--color-sumi)] transition-colors hover:bg-[var(--color-clay-high)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            間違えた問題だけ再挑戦 ({wrongCount})
          </button>
          <button
            type="button"
            onClick={onNewTest}
            className="min-h-[42px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-sumi)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-ink-muted)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            新しいテストを設定
          </button>
        </div>
      </div>

      {/* Hero Score Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-5">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">今回のスコア</div>
          <div className="font-headline mt-1 text-3xl font-semibold text-[var(--color-sumi)] font-mono-num">
            {correct} / {total}
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--color-moss)] font-mono-num">
            正答率 {rate}%
          </div>
        </div>

        <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-5">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            合格基準判定（70%目安）
          </div>
          <div
            className={`font-headline mt-1 text-3xl font-semibold ${
              passed ? 'text-[var(--color-moss)]' : 'text-[var(--color-vermilion)]'
            }`}
          >
            {passed ? '合格圏内' : '要強化'}
          </div>
          <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
            {passed
              ? '準2級合格目安（70%以上）に達しています。'
              : '誤答を確認し、70%以上を目指して再演習しましょう。'}
          </div>
        </div>

        <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-5">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">出題形式内訳</div>
          <div className="font-headline mt-1 text-3xl font-semibold text-[var(--color-sumi)] font-mono-num">
            {breakdown.length} 分野
          </div>
          <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
            {result.gradingMode === 'instant' ? 'リアルタイム採点' : '本番形式一括採点'}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {breakdown.length > 0 && (
        <div className="space-y-3 rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-5">
          <h3 className="font-headline text-base font-semibold text-[var(--color-sumi)]">
            分野別正答率
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {breakdown.map(({ category, total: ct, correct: cc, rate: cr }) => (
              <div key={category.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--color-sumi)]">{category.short}</span>
                  <span className="font-mono-num text-[var(--color-ink-muted)]">
                    {cc}/{ct}問（{cr}%）
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--color-clay-high)]">
                  <div
                    className={`h-full transition-[transform] duration-200 origin-left ${
                      cr >= 70 ? 'bg-[var(--color-moss)]' : 'bg-[var(--color-vermilion)]'
                    }`}
                    style={{ transform: `scaleX(${cr / 100})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `すべて表示 (${total})` },
            { id: 'ng', label: `誤答のみ表示 (${wrongCount})` },
            { id: 'ok', label: `正解のみ表示 (${correct})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] rounded-[2px] border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'border-[var(--color-sumi)] bg-[var(--color-sumi)] text-[var(--color-washi)]'
                : 'border-[var(--color-rule)] bg-[var(--color-clay-low)] text-[var(--color-sumi)] hover:border-[var(--color-sumi)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Review List */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-6 text-sm text-[var(--color-ink-muted)]">
            該当する問題はありません。
          </div>
        ) : (
          filteredItems.map((it) => {
            const q = questionMap.get(it.qId);
            if (!q) return null;
            const catObj = CATEGORIES.find((c) => c.id === q.cat);

            return (
              <article
                key={it.qId}
                className={`space-y-2 rounded-[2px] border p-5 ${
                  it.isCorrect
                    ? 'border-[var(--color-moss)]/50 bg-[var(--color-moss-bg)]/55'
                    : 'border-[var(--color-error-ink)]/50 bg-[var(--color-error-bg)]/55'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      it.isCorrect ? 'text-[var(--color-moss)]' : 'text-[var(--color-error-ink)]'
                    }`}
                  >
                    {it.isCorrect ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {it.isCorrect ? '○ 正解' : '× 不正解'}
                  </span>
                  <span aria-hidden="true" className="text-[var(--color-rule)]">
                    ·
                  </span>
                  <span className="text-[var(--color-ink-muted)]">{catObj ? catObj.short : ''}</span>
                  <span aria-hidden="true" className="text-[var(--color-rule)]">
                    ·
                  </span>
                  <span className="font-mono-num text-[var(--color-ink-muted)]">{q.id}</span>
                </div>

                <div className="font-headline text-[1.0625rem] leading-relaxed text-[var(--color-sumi)]">
                  <PromptText text={q.prompt} category={q.cat} />
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  <span>
                    <strong>正答：</strong>
                    <span className="font-headline font-semibold">{q.answer}</span>
                  </span>
                  <span className="text-[var(--color-ink-muted)]">
                    <strong>あなたの解答：</strong>
                    {it.userAns ? it.userAns : '（未解答）'}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {q.explanation}
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
