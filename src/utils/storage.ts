import { CATEGORIES } from '../data/questions';
import type { AppState, CategoryId } from '../types';

const STORAGE_KEY = 'kanken_pre2_workbook_state_v1';

const VALID_CAT_IDS = new Set<CategoryId>(CATEGORIES.map((c) => c.id));

export function createDefaultState(): AppState {
  return {
    selectedCats: CATEGORIES.map((c) => c.id),
    statsByQId: {},
    bookmarks: [],
    sessionsCount: 0,
    lastResult: null,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return createDefaultState();

    const selectedCats = Array.isArray(parsed.selectedCats)
      ? parsed.selectedCats.filter((id): id is CategoryId => VALID_CAT_IDS.has(id as CategoryId))
      : [];

    return {
      selectedCats: selectedCats.length > 0 ? selectedCats : CATEGORIES.map((c) => c.id),
      statsByQId: parsed.statsByQId && typeof parsed.statsByQId === 'object' ? parsed.statsByQId : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.filter((id) => typeof id === 'string') : [],
      sessionsCount: typeof parsed.sessionsCount === 'number' ? parsed.sessionsCount : 0,
      lastResult:
        parsed.lastResult &&
        typeof parsed.lastResult === 'object' &&
        Array.isArray(parsed.lastResult.items)
          ? parsed.lastResult
          : null,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures
  }
}
