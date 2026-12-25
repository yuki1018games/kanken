import { useCallback, useEffect, useMemo, useState } from 'react';
import { PoolExplorerView } from './components/PoolExplorerView';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import { SetupView } from './components/SetupView';
import { CATEGORIES, QUESTION_POOL } from './data/pool';
import type {
  ActiveQuiz,
  AppState,
  CategoryId,
  Question,
  QuizConfig,
  ViewName,
} from './types';
import {
  checkQuestionCorrect,
  formatCategoryStats,
  getMissedIds,
  shuffleArray,
} from './utils/quiz';
import { createDefaultState, loadAppState, saveAppState } from './utils/storage';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz | null>(null);
  const [view, setView] = useState<ViewName>('setup');
  const [resetArmed, setResetArmed] = useState(false);

  const [config, setConfig] = useState<QuizConfig>({
    count: '10',
    order: 'random',
    grading: 'instant',
    kakitoriMode: 'choice',
  });

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const missedIds = useMemo(() => getMissedIds(appState), [appState]);

  const summary = useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    let weakest: { short: string; rate: number } | null = null;

    for (const cat of CATEGORIES) {
      const cs = formatCategoryStats(cat.id, QUESTION_POOL, appState.statsByQId);
      totalAttempts += cs.attempts;
      totalCorrect += cs.correct;
      if (cs.attempts > 0 && cs.rate !== null) {
        if (!weakest || cs.rate < weakest.rate) {
          weakest = { short: cat.short, rate: cs.rate };
        }
      }
    }

    const accuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

    return {
      totalAttempts,
      accuracy,
      weakest,
    };
  }, [appState.statsByQId]);

  const buildChoicesMap = useCallback((questions: Question[]) => {
    const map: Record<string, string[]> = {};
    for (const q of questions) {
      if (q.type === 'choice_fixed') {
        map[q.id] = [...q.choices];
      } else if (q.choices && q.choices.length > 0) {
        map[q.id] = shuffleArray(q.choices);
      }
    }
    return map;
  }, []);

  const launchQuiz = useCallback(
    (customIds?: string[], overrideCats?: CategoryId[], singleForceInstant?: boolean) => {
      let pool: Question[];

      if (customIds && customIds.length > 0) {
        const idSet = new Set(customIds);
        pool = QUESTION_POOL.filter((q) => idSet.has(q.id));
      } else {
        const cats = overrideCats ?? appState.selectedCats;
        pool = QUESTION_POOL.filter((q) => cats.includes(q.cat));
      }

      if (pool.length === 0) return;

      let ordered = [...pool];
      if (config.order === 'random' || Boolean(customIds)) {
        ordered = shuffleArray(ordered);
      } else if (config.order === 'weak_first') {
        ordered = shuffleArray(ordered).sort((a, b) => {
          const sa = appState.statsByQId[a.id];
          const sb = appState.statsByQId[b.id];
          const scoreA = !sa ? 1 : sa.lastCorrect === false ? 0 : 2;
          const scoreB = !sb ? 1 : sb.lastCorrect === false ? 0 : 2;
          return scoreA - scoreB;
        });
      }

      const targetCount =
        customIds || config.count === 'all'
          ? ordered.length
          : Math.min(Number(config.count), ordered.length);

      const selectedQuestions = ordered.slice(0, targetCount);

      setActiveQuiz({
        questions: selectedQuestions,
        index: 0,
        answers: {},
        checked: {},
        choicesMap: buildChoicesMap(selectedQuestions),
        gradingMode: singleForceInstant ? 'instant' : config.grading,
        kakitoriMode: config.kakitoriMode,
      });
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [appState.selectedCats, appState.statsByQId, config, buildChoicesMap]
  );

  const recordAnswerStat = useCallback((prev: AppState, qId: string, isCorrect: boolean): AppState => {
    const existing = prev.statsByQId[qId] || { attempts: 0, correct: 0, lastCorrect: null };
    return {
      ...prev,
      statsByQId: {
        ...prev.statsByQId,
        [qId]: {
          attempts: existing.attempts + 1,
          correct: existing.correct + (isCorrect ? 1 : 0),
          lastCorrect: isCorrect,
        },
      },
    };
  }, []);

  const handleToggleCategory = useCallback((catId: CategoryId) => {
    setAppState((prev) => {
      const exists = prev.selectedCats.includes(catId);
      const nextCats = exists
        ? prev.selectedCats.filter((id) => id !== catId)
        : [...prev.selectedCats, catId];
      return { ...prev, selectedCats: nextCats };
    });
  }, []);

  const handleSelectAll = useCallback((selected: boolean) => {
    setAppState((prev) => ({
      ...prev,
      selectedCats: selected ? CATEGORIES.map((c) => c.id) : [],
    }));
  }, []);

  const handleQuickStartCategory = useCallback(
    (catId: CategoryId) => {
      setAppState((prev) => ({ ...prev, selectedCats: [catId] }));
      launchQuiz(undefined, [catId]);
    },
    [launchQuiz]
  );

  const handleToggleBookmark = useCallback((qId: string) => {
    setAppState((prev) => {
      const exists = prev.bookmarks.includes(qId);
      return {
        ...prev,
        bookmarks: exists ? prev.bookmarks.filter((id) => id !== qId) : [...prev.bookmarks, qId],
      };
    });
  }, []);

  const handleSelectChoice = useCallback(
    (option: string) => {
      if (!activeQuiz) return;
      const q = activeQuiz.questions[activeQuiz.index];
      if (activeQuiz.checked[q.id] !== undefined) return;

      if (activeQuiz.gradingMode === 'instant') {
        const isOk = checkQuestionCorrect(q, option);
        setActiveQuiz((prev) =>
          prev
            ? {
                ...prev,
                answers: { ...prev.answers, [q.id]: option },
                checked: { ...prev.checked, [q.id]: isOk },
              }
            : null
        );
        setAppState((prev) => recordAnswerStat(prev, q.id, isOk));
      } else {
        setActiveQuiz((prev) =>
          prev ? { ...prev, answers: { ...prev.answers, [q.id]: option } } : null
        );
      }
    },
    [activeQuiz, recordAnswerStat]
  );

  const handleInputChange = useCallback(
    (value: string) => {
      if (!activeQuiz) return;
      const q = activeQuiz.questions[activeQuiz.index];
      setActiveQuiz((prev) =>
        prev ? { ...prev, answers: { ...prev.answers, [q.id]: value } } : null
      );
    },
    [activeQuiz]
  );

  const handleSubmitAnswer = useCallback(() => {
    if (!activeQuiz) return;
    const q = activeQuiz.questions[activeQuiz.index];
    const userAns = activeQuiz.answers[q.id] || '';
    if (!userAns.trim() || activeQuiz.checked[q.id] !== undefined) return;

    const isOk = checkQuestionCorrect(q, userAns);
    setActiveQuiz((prev) =>
      prev ? { ...prev, checked: { ...prev.checked, [q.id]: isOk } } : null
    );
    setAppState((prev) => recordAnswerStat(prev, q.id, isOk));
  }, [activeQuiz, recordAnswerStat]);

  const handleMove = useCallback((delta: number) => {
    setActiveQuiz((prev) => {
      if (!prev) return null;
      const nextIdx = prev.index + delta;
      if (nextIdx < 0 || nextIdx >= prev.questions.length) return prev;
      return { ...prev, index: nextIdx };
    });
  }, []);

  const handleFinishQuiz = useCallback(() => {
    if (!activeQuiz) return;
    const quizSnapshot = activeQuiz;
    const items = quizSnapshot.questions.map((q) => {
      const userAns = quizSnapshot.answers[q.id] || '';
      const alreadyChecked = quizSnapshot.checked[q.id];
      const isOk =
        alreadyChecked !== undefined ? alreadyChecked : checkQuestionCorrect(q, userAns);
      return {
        qId: q.id,
        userAns,
        isCorrect: isOk,
        needsRecord: alreadyChecked === undefined,
      };
    });

    setAppState((prev) => {
      let next = prev;
      for (const item of items) {
        if (item.needsRecord) {
          next = recordAnswerStat(next, item.qId, item.isCorrect);
        }
      }
      return {
        ...next,
        sessionsCount: (next.sessionsCount || 0) + 1,
        lastResult: {
          timestamp: Date.now(),
          gradingMode: quizSnapshot.gradingMode,
          items: items.map(({ qId, userAns, isCorrect }) => ({ qId, userAns, isCorrect })),
        },
      };
    });

    setActiveQuiz(null);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeQuiz, recordAnswerStat]);

  const handleAbortQuiz = useCallback(() => {
    setActiveQuiz(null);
    setView('setup');
  }, []);

  const handleRetryWrongFromResult = useCallback(() => {
    if (!appState.lastResult) return;
    const wrongIds = appState.lastResult.items.filter((i) => !i.isCorrect).map((i) => i.qId);
    if (wrongIds.length > 0) launchQuiz(wrongIds);
  }, [appState.lastResult, launchQuiz]);

  const handleResetHistory = useCallback(() => {
    if (!resetArmed) {
      setResetArmed(true);
      window.setTimeout(() => setResetArmed(false), 3500);
      return;
    }
    setResetArmed(false);
    setAppState(createDefaultState());
    if (view === 'result') setView('setup');
  }, [resetArmed, view]);

  return (
    <div className="min-h-screen bg-[var(--color-washi)] text-[var(--color-sumi)]">
      {/* Top Bar Contract: Wordmark — Nav Links — Primary Action */}
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-washi)]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:gap-8 sm:px-8">
          <button
            type="button"
            onClick={() => setView('setup')}
            className="font-headline text-lg font-semibold tracking-tight text-[var(--color-sumi)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            漢検準二級 実戦演習帳
          </button>

          <nav
            aria-label="画面切り替え"
            className="flex flex-wrap items-center gap-5 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setView('setup')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'setup'
                  ? 'border-[var(--color-sumi)] text-[var(--color-sumi)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-sumi)]'
              }`}
            >
              出題設定
            </button>
            {activeQuiz && (
              <button
                type="button"
                onClick={() => setView('quiz')}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'quiz'
                    ? 'border-[var(--color-sumi)] text-[var(--color-sumi)]'
                    : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-sumi)]'
                }`}
              >
                演習中
              </button>
            )}
            {appState.lastResult && (
              <button
                type="button"
                onClick={() => setView('result')}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'result'
                    ? 'border-[var(--color-sumi)] text-[var(--color-sumi)]'
                    : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-sumi)]'
                }`}
              >
                前回の結果
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('pool')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'pool'
                  ? 'border-[var(--color-sumi)] text-[var(--color-sumi)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-sumi)]'
              }`}
            >
              全問題一覧
            </button>
          </nav>

          <button
            type="button"
            disabled={missedIds.length === 0}
            onClick={() => launchQuiz(missedIds)}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-moss)] bg-[var(--color-moss)] px-4 text-xs font-medium text-[var(--color-washi)] transition-colors hover:bg-[var(--color-sumi)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            間違えた問題を復習 ({missedIds.length})
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1160px] space-y-8 px-5 py-8 sm:px-8 sm:py-10">
        {/* Masthead */}
        <section className="flex items-start justify-between gap-6 border-b border-[var(--color-rule)] pb-7">
          <div className="max-w-[65ch] space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--color-moss)]">
              <span>日本漢字能力検定 準2級</span>
              <span aria-hidden="true">·</span>
              <span>2020年度改定 配当漢字表準拠</span>
            </div>
            <h1 className="font-headline text-[clamp(1.85rem,1.4rem+1.4vw,2.6rem)] font-semibold leading-[1.15] tracking-tight text-[var(--color-sumi)]">
              漢検準二級 実戦演習帳
            </h1>
            <p className="font-headline text-[clamp(1rem,0.95rem+0.25vw,1.1875rem)] font-medium leading-relaxed text-[var(--color-moss)]">
              大問一〜九の出題形式に完全対応した全{QUESTION_POOL.length}問（漢検3級・準2級漢字追加対応）の漢字演習
            </p>
          </div>
          <div
            aria-hidden="true"
            className="seal-stamp shrink-0 rounded-[2px] border border-[var(--color-vermilion)] px-1.5 py-2.5 font-headline text-sm font-semibold text-[var(--color-vermilion)]"
          >
            準二級演習
          </div>
        </section>

        {/* Summary Metrics */}
        <section
          aria-label="学習状況サマリー"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] px-5 py-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">収録問題プール</div>
            <div className="font-headline mt-1 text-2xl font-semibold text-[var(--color-sumi)] font-mono-num">
              {QUESTION_POOL.length} 問
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--color-moss)] font-mono-num">
              {CATEGORIES.length}分野 × 各{Math.round(QUESTION_POOL.length / CATEGORIES.length)}問収録
            </div>
          </div>

          <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] px-5 py-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">累計解答数</div>
            <div className="font-headline mt-1 text-2xl font-semibold text-[var(--color-sumi)] font-mono-num">
              {summary.totalAttempts} 問
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--color-moss)] font-mono-num">
              演習回数: {appState.sessionsCount} 回
            </div>
          </div>

          <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] px-5 py-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">通算正答率</div>
            <div className="font-headline mt-1 text-2xl font-semibold text-[var(--color-sumi)] font-mono-num">
              {summary.accuracy !== null ? `${summary.accuracy}%` : '—'}
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--color-moss)]">
              合格基準目安: 70%以上
            </div>
          </div>

          <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] px-5 py-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">要復習・弱点分野</div>
            <div className="font-headline mt-1 text-xl font-semibold leading-snug text-[var(--color-sumi)] font-mono-num">
              {summary.weakest
                ? `${summary.weakest.short}（${summary.weakest.rate}%）`
                : '未計測'}
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--color-moss)] font-mono-num">
              要復習問題: {missedIds.length} 問
            </div>
          </div>
        </section>

        {/* Active View */}
        <main>
          {view === 'setup' && (
            <SetupView
              appState={appState}
              config={config}
              onConfigChange={setConfig}
              onToggleCategory={handleToggleCategory}
              onSelectAll={handleSelectAll}
              onQuickStartCategory={handleQuickStartCategory}
              onStartQuiz={() => launchQuiz()}
            />
          )}

          {view === 'quiz' && activeQuiz && (
            <QuizView
              quiz={activeQuiz}
              bookmarks={appState.bookmarks}
              onSelectChoice={handleSelectChoice}
              onInputChange={handleInputChange}
              onSubmitAnswer={handleSubmitAnswer}
              onMove={handleMove}
              onFinish={handleFinishQuiz}
              onAbort={handleAbortQuiz}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {view === 'result' && appState.lastResult && (
            <ResultView
              result={appState.lastResult}
              onRetryWrong={handleRetryWrongFromResult}
              onNewTest={() => setView('setup')}
            />
          )}

          {view === 'pool' && (
            <PoolExplorerView
              appState={appState}
              onToggleBookmark={handleToggleBookmark}
              onStartSingleQuestion={(qId) => launchQuiz([qId], undefined, true)}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-rule)] pt-5 text-xs text-[var(--color-ink-muted)]">
          <div className="space-y-1">
            <div>出典準拠：日本漢字能力検定協会「級別漢字表（2020年2月発表）」および公式準2級試験出題形式</div>
            <div>漢検準2級 対象範囲：準2級配当漢字および3級〜10級配当漢字（学習履歴はブラウザ内に自動保存）</div>
          </div>
          <button
            type="button"
            onClick={handleResetHistory}
            className={`min-h-[34px] rounded-[2px] border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              resetArmed
                ? 'border-[var(--color-vermilion)] bg-[var(--color-error-bg)] text-[var(--color-vermilion)]'
                : 'border-[var(--color-rule)] bg-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-sumi)] hover:text-[var(--color-sumi)]'
            }`}
          >
            {resetArmed ? 'もう一度押すと履歴を消去' : '学習履歴をリセット'}
          </button>
        </footer>
      </div>
    </div>
  );
}
