/**
 * 初回起動時のデータ。サンプルの単語帳が 1 冊入っている。
 */
import type { AppState } from './types';

const SAMPLE: [string, string][] = [
  ['persistent', '粘り強い、持続する'], ['abundant', '豊富な'], ['acquire', '習得する、獲得する'],
  ['candid', '率直な'], ['diligent', '勤勉な'], ['eloquent', '雄弁な'], ['feasible', '実現可能な'],
  ['genuine', '本物の'], ['hinder', '妨げる'], ['inevitable', '避けられない'], ['meticulous', '細心の'],
  ['notion', '考え、概念'], ['obsolete', '時代遅れの'], ['plausible', 'もっともらしい'], ['reluctant', '気が進まない'],
  ['scrutinize', '精査する'], ['tentative', '仮の、暫定的な'], ['undermine', '損なう、弱める'], ['versatile', '多才な、用途の広い'],
  ['vivid', '鮮やかな'], ['ambiguous', 'あいまいな'], ['compelling', '説得力のある'], ['deteriorate', '悪化する'],
  ['elaborate', '手の込んだ、詳しく述べる'], ['fluctuate', '変動する'], ['imply', '暗に示す'], ['mundane', '平凡な'],
  ['prevail', '普及する、勝る'], ['resilient', '回復力のある'], ['substantial', 'かなりの、実質的な'],
];

/** 既定の復習する日: 0,1,2 で 3 日連続、その後 4,7,14,30 日目 */
export const DEFAULT_INTERVALS = [0, 1, 2, 4, 7, 14, 30];

/**
 * 初期データを作る。
 * サンプルの単語帳は 8 日前に始めたことにして、開いてすぐ復習の様子が見えるようにしている。
 */
export function defaultState(today: number): AppState {
  const startDay = today - 8;
  return {
    notiEnabled: true,
    slots: [
      { time: '08:00', on: true },
      { time: '12:30', on: true },
      { time: '21:00', on: true },
    ],
    newPerDay: 3,
    introOrder: 'csv',
    intervals: DEFAULT_INTERVALS,
    decks: [
      {
        id: 'sample',
        name: 'サンプル（英検準1級レベル）',
        enabled: true,
        startDay,
        introducedThrough: startDay - 1,
        words: SAMPLE.map(([en, ja], i) => ({ id: `sample-${i}`, en, ja, order: i, seed: Math.random(), introducedOn: null })),
      },
    ],
    dayOffset: 0,
    onboarded: false,
  };
}

/** 保存データの最低限の形をチェックする（壊れたデータや古い形式なら false） */
export function isValidState(s: unknown): s is AppState {
  if (!s || typeof s !== 'object') return false;
  const o = s as Record<string, unknown>;
  return (
    Array.isArray(o.decks) &&
    Array.isArray(o.slots) &&
    Array.isArray(o.intervals) &&
    typeof o.newPerDay === 'number' &&
    o.decks.every((d) => d && typeof d === 'object' && Array.isArray((d as Record<string, unknown>).words))
  );
}
