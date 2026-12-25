const KANA_CHARS = [
  'あ', 'い', 'う', 'え', 'お',
  'か', 'き', 'く', 'け', 'こ',
  'さ', 'し', 'す', 'せ', 'そ',
  'た', 'ち', 'つ', 'て', 'と',
  'な', 'に', 'ぬ', 'ね', 'の',
  'は', 'ひ', 'ふ', 'へ', 'ほ',
  'ま', 'み', 'む', 'め', 'も',
  'や', 'ゆ', 'よ', 'ら', 'り',
  'る', 'れ', 'ろ', 'わ', 'を',
  'ん', 'ー',
];

const DAKUTEN_MAP: Record<string, string> = {
  か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご',
  さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ',
  た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど',
  は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ',
  が: 'か', ぎ: 'き', ぐ: 'く', げ: 'け', ご: 'こ',
  ざ: 'さ', じ: 'し', ず: 'す', ぜ: 'せ', ぞ: 'そ',
  だ: 'た', ぢ: 'ち', づ: 'つ', で: 'て', ど: 'と',
  ば: 'は', び: 'ひ', ぶ: 'ふ', べ: 'へ', ぼ: 'ほ',
};

const HANDAKUTEN_MAP: Record<string, string> = {
  は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ',
  ば: 'ぱ', び: 'ぴ', ぶ: 'ぷ', べ: 'ぺ', ぼ: 'ほ',
  ぱ: 'は', ぴ: 'ひ', ぷ: 'ふ', ぺ: 'へ', ぽ: 'ほ',
};

const SMALL_MAP: Record<string, string> = {
  や: 'ゃ', ゆ: 'ゅ', よ: 'ょ', つ: 'っ', あ: 'ぁ', い: 'ぃ', う: 'ぅ', え: 'ぇ', お: 'ぉ',
  ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', っ: 'つ', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お',
};

export type KanaModifier = 'dakuten' | 'handakuten' | 'small';

export function modifyLastKana(value: string, kind: KanaModifier): string {
  if (!value) return value;
  const last = value.slice(-1);
  const map = kind === 'dakuten' ? DAKUTEN_MAP : kind === 'handakuten' ? HANDAKUTEN_MAP : SMALL_MAP;
  return map[last] ? value.slice(0, -1) + map[last] : value;
}

interface KanaKeyboardProps {
  onAppend: (char: string) => void;
  onModify: (kind: KanaModifier) => void;
  onBackspace: () => void;
  onClear: () => void;
}

export function KanaKeyboard({ onAppend, onModify, onBackspace, onClear }: KanaKeyboardProps) {
  return (
    <div className="rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-washi)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--color-ink-muted)]">
          ひらがな入力補助キー（直接タイピングも可能です）
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onModify('dakuten')}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ゛濁音
          </button>
          <button
            type="button"
            onClick={() => onModify('handakuten')}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ゜半濁音
          </button>
          <button
            type="button"
            onClick={() => onModify('small')}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            小文字
          </button>
          <button
            type="button"
            onClick={onBackspace}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            1字消去
          </button>
          <button
            type="button"
            onClick={onClear}
            className="min-h-[38px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay)] px-2.5 text-xs font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            全消去
          </button>
        </div>
      </div>

      <div className="grid grid-cols-10 gap-1 sm:grid-cols-12 md:grid-cols-[repeat(auto-fill,minmax(42px,1fr))]">
        {KANA_CHARS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => onAppend(ch)}
            className="min-h-[40px] rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-clay-low)] text-sm font-medium text-[var(--color-sumi)] transition-colors hover:border-[var(--color-sumi)] hover:bg-[var(--color-clay-high)] cursor-pointer"
          >
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
}
