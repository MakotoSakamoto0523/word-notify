/**
 * アプリで扱うデータの型。
 * プロトタイプ（prototype/index.html）の state と同じ構造。
 */

/** 単語 1 件 */
export type Word = {
  id: string;
  /** 英単語 */
  en: string;
  /** 日本語訳 */
  ja: string;
  /** 登録順（CSV の行の順番） */
  order: number;
  /** ランダム順で導入するときの並べ替え用の乱数 */
  seed: number;
  /** 導入日（初めて出題する日）。日付は todayIdx() と同じ「1970/1/1 からの日数」。未導入なら null */
  introducedOn: number | null;
};

/** 単語帳 */
export type Deck = {
  id: string;
  name: string;
  /** 通知の対象にするか */
  enabled: boolean;
  /** 単語帳を使い始めた日 */
  startDay: number;
  /** どの日まで導入日を割り当て済みか（ensureIntroductions が使う） */
  introducedThrough: number;
  words: Word[];
};

/** 通知する時刻 */
export type Slot = {
  /** "HH:MM" 形式 */
  time: string;
  on: boolean;
};

export type IntroOrder = 'csv' | 'random';

/** アプリ全体のデータ */
export type AppState = {
  /** 通知全体のオン・オフ */
  notiEnabled: boolean;
  slots: Slot[];
  /** 1 日に新しく出す単語数 */
  newPerDay: number;
  /** 新しい単語の順番 */
  introOrder: IntroOrder;
  /** 復習する日（導入日を 0 日目とした日数） */
  intervals: number[];
  decks: Deck[];
  /** ホームで「前の日 / 次の日」を押して、今日から何日ずらして見ているか（テスト用） */
  dayOffset: number;
  /** 初回ガイドを見終わったか */
  onboarded: boolean;
};

/** ある日に出題する単語。diff は導入から何日目か（0 = 新規、1 以上 = 復習） */
export type ScheduledWord = Word & { diff: number; deckName: string };

/** 1 回の通知（時刻と、その通知に載せる単語） */
export type NotificationBucket = { time: string; words: ScheduledWord[] };
