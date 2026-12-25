import { ArrowRight, Check } from 'lucide-react';
import { CATEGORIES, QUESTION_POOL } from '../data/pool';
import type { AppState, CategoryId, GradingMode, KakitoriMode, OrderMode, QuizConfig } from '../types';
import { formatCategoryStats } from '../utils/quiz';

interface SetupViewProps {
  appState: AppState;
  config: QuizConfig;
  onConfigChange: (next: QuizConfig) => void;
  onToggleCategory: (catId: CategoryId) => void;
  onSelectAll: (selected: boolean) => void;
  onQuickStartCategory: (catId: CategoryId) => void;
  onStartQuiz: () => void;
}

export function SetupView({
  appState,
  config,
  onConfigChange,
  onToggleCategory,
  onSelectAll,
  onQuickStartCategory,
  onStartQuiz,
}: SetupViewProps) {
  const selectedPoolCount = QUESTION_POOL.filter((q) =>
    appState.selectedCats.includes(q.cat)
  ).length;
  const catCount = appState.selectedCats.length;
  const perCatCount = Math.round(QUESTION_POOL.length / CATEGORIES.length);

  return (
    <div className="space-y-10">
      {/* Section 1: Categories */}
      <section aria-labelledby="setup-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-4">
          <div>
            <h2
              id="setup-heading"
              className="font-headline text-2xl font-semibold text-[var(--color-sumi)]"
            >
              1. 出題形式（大問）を選択
            </h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)] font-mono-num">
              対策したい大問を自由に組み合わせられます（複数選択可・各分野{perCatCount}問）。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectAll(true)}
              className="min-h-[38px] rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-clay-low)] px-4 py-1.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              全分野を選択
            </button>
            <button
              type="button"
              onClick={() => onSelectAll(false)}
              className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-transparent px-4 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-low)] hover:text-[var(--color-sumi)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              選択を解除
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const isSelected = appState.selectedCats.includes(cat.id);
            const stats = formatCategoryStats(cat.id, QUESTION_POOL, appState.statsByQId);

            return (
              <div
                key={cat.id}
                className={`flex flex-col justify-between gap-4 rounded-[2px] border p-5 transition-colors ${
                  isSelected
                    ? 'border-[var(--color-sumi)] bg-[var(--color-clay)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-clay-low)] hover:border-[var(--color-ink-muted)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-label={`${cat.name}を選択`}
                    onClick={() => onToggleCategory(cat.id)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--color-sumi)] bg-[var(--color-sumi)] text-[var(--color-washi)]'
                        : 'border-[var(--color-ink-muted)] bg-[var(--color-washi)]'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCategory(cat.id)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="font-headline text-[1.0625rem] font-semibold leading-snug text-[var(--color-sumi)]">
                      {cat.name}
                    </div>
                    <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-[var(--color-ink-muted)]">
                      {cat.desc}
                    </p>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] font-mono-num">
                    <span>収録 {stats.total}問</span>
                    <span aria-hidden="true">·</span>
                    <span>習得 {stats.mastered}/{stats.total}</span>
                    <span aria-hidden="true">·</span>
                    <span className={stats.rate !== null && stats.rate >= 70 ? 'text-[var(--color-moss)] font-medium' : stats.rate !== null ? 'text-[var(--color-vermilion)] font-medium' : ''}>
                      {stats.rate !== null ? `${stats.rate}%` : '未演習'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickStartCategory(cat.id)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-washi)] px-3 py-1 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    単独で解く
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Config & Launch */}
      <section aria-labelledby="config-heading">
        <div className="mb-4">
          <h2
            id="config-heading"
            className="font-headline text-2xl font-semibold text-[var(--color-sumi)]"
          >
            2. 出題数とテスト方式を設定
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)] font-mono-num">
            現在 {catCount}分野（計 {selectedPoolCount}問）が選択されています。
          </p>
        </div>

        <div className="grid grid-cols-1 items-end gap-5 rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-clay-low)] p-6 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cfg-count" className="text-xs font-bold text-[var(--color-sumi)]">
              出題問題数
            </label>
            <select
              id="cfg-count"
              value={config.count}
              onChange={(e) => onConfigChange({ ...config, count: e.target.value })}
              className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
            >
              <option value="5">5問（スキマ時間）</option>
              <option value="10">10問（標準演習）</option>
              <option value="20">20問（集中テスト）</option>
              <option value="30">30問（実戦模試）</option>
              <option value="50">50問（単元制覇）</option>
              <option value="all">全問（選択分野すべて）</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cfg-order" className="text-xs font-bold text-[var(--color-sumi)]">
              出題順序
            </label>
            <select
              id="cfg-order"
              value={config.order}
              onChange={(e) => onConfigChange({ ...config, order: e.target.value as OrderMode })}
              className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
            >
              <option value="random">ランダム出題</option>
              <option value="weak_first">未正解・誤答優先</option>
              <option value="sequential">収録順に出題</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cfg-grading" className="text-xs font-bold text-[var(--color-sumi)]">
              採点方式
            </label>
            <select
              id="cfg-grading"
              value={config.grading}
              onChange={(e) =>
                onConfigChange({ ...config, grading: e.target.value as GradingMode })
              }
              className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
            >
              <option value="instant">リアルタイム採点（1問ずつ解説）</option>
              <option value="batch">本番形式（終了後に一括採点）</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cfg-kakitori-mode" className="text-xs font-bold text-[var(--color-sumi)]">
              書き取り解答方式
            </label>
            <select
              id="cfg-kakitori-mode"
              value={config.kakitoriMode}
              onChange={(e) =>
                onConfigChange({ ...config, kakitoriMode: e.target.value as KakitoriMode })
              }
              className="min-h-[44px] w-full rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-washi)] px-3 text-sm text-[var(--color-sumi)]"
            >
              <option value="choice">4択から選択（標準）</option>
              <option value="input">漢字直接入力（キーボード変換）</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
            <button
              type="button"
              onClick={onStartQuiz}
              disabled={catCount === 0}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--color-sumi)] bg-[var(--color-sumi)] px-5 text-sm font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-ink-muted)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              テストを開始する
            </button>
          </div>
        </div>
        {catCount === 0 && (
          <p className="mt-2 text-xs font-medium text-[var(--color-error-ink)]">
            少なくとも1つの出題形式を選択してください。
          </p>
        )}
      </section>
    </div>
  );
}
