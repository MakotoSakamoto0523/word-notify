/**
 * 出題ロジック（忘却曲線に基づく間隔反復）。要件定義書 4.4 章の実装。
 *
 * 画面（React）から切り離した、入力から出力が決まるだけの関数にしている。
 * そのため単体テストがしやすく、将来サーバー側（AWS Lambda）へもほぼそのまま移せる。
 */
import type { AppState, Deck, NotificationBucket, ScheduledWord, Word } from './types';

/** 1 日をミリ秒で表した値 */
export const DAY_MS = 86_400_000;

/**
 * 日付を「1970/1/1 からの経過日数」の整数で表す。
 * 端末の時差を補正しているので、日本なら日本時間の 0 時で日付が切り替わる。
 * 日付を整数で扱うと、「導入日から何日目か」が引き算だけで求められる。
 */
export function dayIndex(date: Date = new Date()): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / DAY_MS);
}

/** dayIndex の整数を Date に戻す（表示用。UTC として扱うと日付がずれない） */
export function dayToDate(day: number): Date {
  return new Date(day * DAY_MS);
}

/** 未導入の単語を、導入する順番に並べる */
function pendingWords(deck: Deck, order: AppState['introOrder']): Word[] {
  return deck.words
    .filter((w) => w.introducedOn === null)
    .sort(order === 'random' ? (a, b) => a.seed - b.seed : (a, b) => a.order - b.order);
}

/**
 * uptoDay までの各日に、新しい単語の導入日を割り当てる。
 * 一度決まった導入日は動かないので、あとで「1 日の新しい単語数」や「出題順」を変えても、
 * 導入済みの単語の復習スケジュールはずれない。
 *
 * 変更がなければ同じ state をそのまま返し、変更があれば新しい state を返す（元の state は書き換えない）。
 */
export function ensureIntroductions(state: AppState, uptoDay: number): AppState {
  let changed = false;
  const decks = state.decks.map((deck) => {
    if (deck.introducedThrough >= uptoDay) return deck;
    changed = true;
    const pending = pendingWords(deck, state.introOrder);
    const assigned = new Map<string, number>();
    for (let d = deck.introducedThrough + 1; d <= uptoDay; d++) {
      // 通知対象外の単語帳は、その間は新しい単語を導入しない
      if (!deck.enabled) continue;
      pending.splice(0, state.newPerDay).forEach((w) => assigned.set(w.id, d));
    }
    return {
      ...deck,
      introducedThrough: uptoDay,
      words: deck.words.map((w) => (assigned.has(w.id) ? { ...w, introducedOn: assigned.get(w.id)! } : w)),
    };
  });
  return changed ? { ...state, decks } : state;
}

/**
 * 指定した日に出題する単語の一覧。
 * 「その日 − 導入日」が intervals（復習する日）に含まれていれば出題する。
 * 例: 導入日が 10、day が 14 なら 4 日目 → intervals に 4 があるので出題。
 */
export function wordsForDay(state: AppState, day: number): ScheduledWord[] {
  const out: ScheduledWord[] = [];
  for (const deck of state.decks) {
    if (!deck.enabled) continue;
    for (const w of deck.words) {
      if (w.introducedOn === null) continue;
      const diff = day - w.introducedOn;
      if (state.intervals.includes(diff)) out.push({ ...w, diff, deckName: deck.name });
    }
  }
  return out.sort((a, b) => a.diff - b.diff);
}

/** 単語の段階。一覧の表示に使う */
export type WordStage =
  | { kind: 'pending' } // 未登場
  | { kind: 'future'; inDays: number } // 表示中の日より後に導入（日付を過去に戻したとき）
  | { kind: 'learning'; diff: number } // 学習中（導入から diff 日目）
  | { kind: 'graduated' }; // 最後の復習日を過ぎた

export function wordStage(word: Word, day: number, intervals: number[]): WordStage {
  if (word.introducedOn === null) return { kind: 'pending' };
  const diff = day - word.introducedOn;
  if (diff < 0) return { kind: 'future', inDays: -diff };
  if (diff > Math.max(...intervals)) return { kind: 'graduated' };
  return { kind: 'learning', diff };
}

/** 全体の進捗（通知対象の単語帳のみ） */
export function progress(state: AppState, day: number) {
  let total = 0;
  let started = 0;
  let graduated = 0;
  for (const deck of state.decks) {
    if (!deck.enabled) continue;
    for (const w of deck.words) {
      total++;
      const stage = wordStage(w, day, state.intervals);
      if (stage.kind === 'learning' || stage.kind === 'graduated') started++;
      if (stage.kind === 'graduated') graduated++;
    }
  }
  return { total, started, graduated };
}

/**
 * その日の単語を、オンになっている通知時刻に振り分ける。
 * 時刻を早い順に並べ、単語を 1 つずつ順番に配る。戻り値の 1 要素が 1 回の通知になる。
 */
export function distribute(state: AppState, words: ScheduledWord[]): NotificationBucket[] {
  const slots = state.slots.filter((s) => s.on).sort((a, b) => a.time.localeCompare(b.time));
  const buckets: NotificationBucket[] = slots.map((s) => ({ time: s.time, words: [] }));
  if (buckets.length === 0) return [];
  words.forEach((w, i) => buckets[i % buckets.length].words.push(w));
  return buckets;
}

/** 「何日目か」から表示用のラベルを作る */
export const stageLabel = (diff: number) => (diff === 0 ? '新規' : `${diff}日目の復習`);

/**
 * 「復習する日」の入力文字列を数値の配列にする。
 * 「0, 1, 2」「0 1 2」「0、1、2」のどれでも読み、0 以上の整数だけを重複なく小さい順に並べる。
 * 読める数字が 1 つもなければ null。
 */
export function parseIntervals(text: string): number[] | null {
  const nums = text
    .split(/[,\s、]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 0);
  return nums.length ? [...new Set(nums)].sort((a, b) => a - b) : null;
}
