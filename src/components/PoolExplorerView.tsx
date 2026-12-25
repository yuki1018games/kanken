import { useMemo, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { CATEGORIES, QUESTION_POOL } from '../data/pool';
import type { AppState, CategoryId } from '../types';
import { getMissedIds } from '../utils/quiz';
import { PromptText } from './PromptText';

interface PoolExplorerViewProps {
  appState: AppState;
  onToggleBookmark: (qId: string) => void;
  onStartSingleQuestion: (qId: string) => void;
}

type StatusFilter = 'all' | 'missed' | 'unseen';
type GradeFilter = 'all' | '3級' | '準2級';

export function PoolExplorerView({
  appState,
  onToggleBookmark,
  onStartSingleQuestion,
}: PoolExplorerViewProps) {
  const [catFilter, setCatFilter] = useState<'all' | CategoryId>('all');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const missedSet = useMemo(() => new Set(getMissedIds(appState)), [appState]);

  const catCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of QUESTION_POOL) {
      map[q.cat] = (map[q.cat] || 0) + 1;
    }
    return map;
  }, []);

  const gradeCounts = useMemo(() => {
    let g3 = 0;
    let gPre2 = 0;
    for (const q of QUESTION_POOL) {
      if (q.grade === '3級') g3++;
      else if (q.grade === '準2級') gPre2++;
    }
    return { g3, gPre2 };
  }, []);

  const matched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QUESTION_POOL.filter((item) => {
      if (catFilter !== 'all' && item.cat !== catFilter) return false;
      if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
      if (statusFilter === 'missed' && !missedSet.has(item.id)) return false;
      if (statusFilter === 'unseen') {
        const st = appState.statsByQId[item.id];
        if (st && st.attempts > 0) return false;
      }
      if (q) {
        const hay = `${item.id} ${item.grade || ''} ${item.prompt} ${item.answer} ${item.explanation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catFilter, gradeFilter, search, statusFilter, missedSet, appState.statsByQId]);

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--color-rule)] pb-4">
        <h2 className="font-headline text-2xl font-semibold text-[var(--color-sumi)] font-mono-num">
          全問題プール・解説一覧（{QUESTION_POOL.length}問）
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          カテゴリ・追加配当級・キーワード検索で、出題語彙と解説を一覧で確認できます。
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] p-5 md:grid-cols-12">
        <div className="flex flex-col gap-1.5 md:col-span-3">
          <label htmlFor="pool-cat-select" className="text-xs font-bold text-[var(--color-sumi)]">
            大問カテゴリ
          </label>
          <select
            id="pool-cat-select"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | CategoryId)}
            className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
          >
            <option value="all">すべて（{QUESTION_POOL.length}問）</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}（{catCounts[c.id] || 0}問）
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-3">
          <label htmlFor="pool-grade-select" className="text-xs font-bold text-[var(--color-sumi)]">
            追加配当級
          </label>
          <select
            id="pool-grade-select"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as GradeFilter)}
            className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
          >
            <option value="all">すべて</option>
            <option value="3級">スプレッドシート追加：3級（{gradeCounts.g3}問）</option>
            <option value="準2級">スプレッドシート追加：準2級（{gradeCounts.gPre2}問）</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-4">
          <label htmlFor="pool-search-input" className="text-xs font-bold text-[var(--color-sumi)]">
            漢字・読み・解説で検索
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]" />
            <input
              id="pool-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="例：慰、勲章、3級、まだれ"
              className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] pl-9 pr-4 text-sm text-[var(--color-sumi)]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label htmlFor="pool-status-select" className="text-xs font-bold text-[var(--color-sumi)]">
            学習状態
          </label>
          <select
            id="pool-status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
          >
            <option value="all">すべて</option>
            <option value="missed">要復習のみ</option>
            <option value="unseen">未解答のみ</option>
          </select>
        </div>
      </div>

      <div className="text-xs font-mono-num text-[var(--color-ink-muted)]">
        表示件数: {matched.length} 問 / 全 {QUESTION_POOL.length} 問
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-washi)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-sumi)] bg-[var(--color-clay-low)] text-xs font-semibold text-[var(--color-ink-muted)]">
              <th className="w-[132px] px-4 py-3 whitespace-nowrap">分野 / 番号</th>
              <th className="min-w-[240px] px-4 py-3">問題</th>
              <th className="w-[160px] px-4 py-3">正答</th>
              <th className="min-w-[260px] px-4 py-3">解説</th>
              <th className="w-[116px] px-4 py-3 text-right whitespace-nowrap">操作</th>
            </tr>
          </thead>
          <tbody>
            {matched.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--color-ink-muted)]">
                  条件に一致する問題が見つかりませんでした。検索条件を変更してください。
                </td>
              </tr>
            ) : (
              matched.map((q) => {
                const catObj = CATEGORIES.find((c) => c.id === q.cat);
                const isBookmarked = appState.bookmarks.includes(q.id);
                const st = appState.statsByQId[q.id];

                return (
                  <tr
                    key={q.id}
                    className="border-b border-[var(--color-rule)] align-top transition-colors hover:bg-[var(--color-clay-low)]/60"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-xs font-medium text-[var(--color-moss)]">
                        {catObj ? catObj.short : q.cat}
                        {q.grade && (
                          <span className="ml-1.5 text-[var(--color-ink-muted)]">· {q.grade}</span>
                        )}
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {q.id}
                      </div>
                      {st && st.attempts > 0 && (
                        <div
                          className={`mt-1 text-[11px] font-medium ${
                            st.lastCorrect ? 'text-[var(--color-moss)]' : 'text-[var(--color-vermilion)]'
                          }`}
                        >
                          {st.lastCorrect ? '前回正解' : '前回誤答'}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-[var(--color-sumi)]">
                      <PromptText text={q.prompt} category={q.cat} />
                    </td>
                    <td className="px-4 py-3 font-headline font-semibold text-[var(--color-sumi)]">
                      {q.answer}
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-[var(--color-ink-muted)]">
                      {q.explanation}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onStartSingleQuestion(q.id)}
                          className="min-h-[32px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap cursor-pointer"
                        >
                          解く
                        </button>
                        <button
                          type="button"
                          aria-label={isBookmarked ? `${q.id}を要復習から外す` : `${q.id}を要復習に追加`}
                          onClick={() => onToggleBookmark(q.id)}
                          className={`flex h-8 w-8 items-center justify-center rounded-[2px] border transition-colors cursor-pointer ${
                            isBookmarked
                              ? 'border-[var(--color-vermilion)] bg-[var(--color-error-bg)] text-[var(--color-vermilion)]'
                              : 'border-[var(--color-rule)] bg-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-sumi)] hover:text-[var(--color-sumi)]'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
