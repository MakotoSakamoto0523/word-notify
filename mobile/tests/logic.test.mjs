// 出題ロジックと CSV 読み込みの単体テスト。
// 実行: npm test（Node.js の標準のテスト機能で、src/logic の TypeScript をそのまま読み込む）
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCSV, wordsFromCSV } from '../src/logic/csv.ts';
import { defaultState, isValidState } from '../src/logic/defaultState.ts';
import { distribute, ensureIntroductions, parseIntervals, progress, wordStage, wordsForDay } from '../src/logic/schedule.ts';

const TODAY = 20000;

test('導入日: サンプル（8 日前に開始、1 日 3 語）は今日までに 27 語が導入される', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY);
  const introduced = s.decks[0].words.filter((w) => w.introducedOn !== null);
  assert.equal(introduced.length, 27);
  assert.equal(s.decks[0].words[0].introducedOn, TODAY - 8);
  assert.equal(s.decks[0].words[26].introducedOn, TODAY);
});

test('導入日: すでに確定済みなら同じオブジェクトを返す（無駄な再描画をしない）', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY);
  assert.equal(ensureIntroductions(s, TODAY), s);
});

test('導入日: 1 日の新しい単語数を変えても、導入済みの単語の導入日は変わらない', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY);
  const before = s.decks[0].words.map((w) => w.introducedOn);
  const changed = ensureIntroductions({ ...s, newPerDay: 10 }, TODAY);
  assert.deepEqual(changed.decks[0].words.map((w) => w.introducedOn), before);
});

test('導入日: 通知対象外の単語帳には導入しない', () => {
  const base = defaultState(TODAY);
  const s = ensureIntroductions({ ...base, decks: [{ ...base.decks[0], enabled: false }] }, TODAY);
  assert.ok(s.decks[0].words.every((w) => w.introducedOn === null));
});

test('出題: 0,1,2,4,7 日目の単語が出る（今日のサンプルは 15 語）', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY);
  const words = wordsForDay(s, TODAY);
  assert.equal(words.length, 15);
  assert.deepEqual([...new Set(words.map((w) => w.diff))], [0, 1, 2, 4, 7]);
});

test('振り分け: 時刻順に 1 語ずつ配る。オフの時刻には配らない', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY);
  const s2 = { ...s, slots: [{ time: '21:00', on: true }, { time: '08:00', on: true }, { time: '12:00', on: false }] };
  const buckets = distribute(s2, wordsForDay(s2, TODAY));
  assert.deepEqual(buckets.map((b) => b.time), ['08:00', '21:00']);
  assert.deepEqual(buckets.map((b) => b.words.length), [8, 7]);
});

test('進捗と段階', () => {
  const s = ensureIntroductions(defaultState(TODAY), TODAY + 40);
  assert.equal(progress(s, TODAY + 40).graduated, 30);
  const w = { introducedOn: TODAY };
  assert.deepEqual(wordStage(w, TODAY - 2, [0, 1]), { kind: 'future', inDays: 2 });
  assert.deepEqual(wordStage(w, TODAY + 1, [0, 1]), { kind: 'learning', diff: 1 });
  assert.deepEqual(wordStage(w, TODAY + 2, [0, 1]), { kind: 'graduated' });
  assert.deepEqual(wordStage({ introducedOn: null }, TODAY, [0]), { kind: 'pending' });
});

test('復習する日の入力: 区切りの違いを吸収し、重複を除いて並べる', () => {
  assert.deepEqual(parseIntervals('7, 0 1、1 2'), [0, 1, 2, 7]);
  assert.deepEqual(parseIntervals('a, -1, 1.5'), null);
});

test('CSV: 引用符・カンマ・改行・BOM・CRLF に対応する', () => {
  const rows = parseCSV('\uFEFFenglish,japanese\r\n"a, b","x ""y"""\r\n\r\nc,"line1\nline2"\n');
  assert.deepEqual(rows, [['english', 'japanese'], ['a, b', 'x "y"'], ['c', 'line1\nline2']]);
});

test('CSV: 空欄と重複（大文字・小文字を区別しない）を飛ばす', () => {
  const r = wordsFromCSV('Japanese,English\n粘り強い,persistent\n,empty\n重複,Persistent\n豊富な,abundant', (n) => `id${n}`);
  assert.ok(r.ok);
  assert.deepEqual(r.words.map((w) => [w.en, w.ja, w.order]), [['persistent', '粘り強い', 0], ['abundant', '豊富な', 1]]);
  assert.equal(r.skipped, 2);
});

test('CSV: 必須の列がなければエラー', () => {
  assert.equal(wordsFromCSV('word,meaning\na,b', String).ok, false);
});

test('保存データの検証: 壊れた形式は弾く', () => {
  assert.equal(isValidState(defaultState(TODAY)), true);
  assert.equal(isValidState({ foo: 1 }), false);
  assert.equal(isValidState(null), false);
});
