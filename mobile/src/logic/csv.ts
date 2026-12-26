/**
 * CSV の読み込み。
 * 形式（暫定）: 1 行目がヘッダー、english と japanese の列が必須。文字コードは UTF-8。
 */
import type { Word } from './types';

/**
 * CSV の文字列を、行ごと・列ごとの 2 次元配列にする。
 *   ・"..." で囲まれた中のカンマや改行は、区切りではなく文字として扱う
 *   ・"..." の中の "" は、" 1 文字として扱う
 *   ・改行は \n と \r\n（Windows 形式）の両方に対応
 *   ・先頭の BOM（Excel が付けることがある見えない文字）を取り除く
 *   ・空の行は捨てる
 */
export function parseCSV(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false; // 今 "..." の中を読んでいるか
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export type ImportResult =
  | { ok: true; words: Word[]; skipped: number }
  | { ok: false; error: string };

/**
 * CSV の文字列から単語の一覧を作る。
 * 空欄の行と、同じ英単語の重複（大文字・小文字は区別しない）は飛ばして件数を数える。
 */
export function wordsFromCSV(text: string, makeId: (n: number) => string): ImportResult {
  const rows = parseCSV(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const iEn = head.indexOf('english');
  const iJa = head.indexOf('japanese');
  if (iEn < 0 || iJa < 0) return { ok: false, error: 'ヘッダーに english と japanese の列が必要です' };

  const seen = new Set<string>();
  const words: Word[] = [];
  let skipped = 0;
  rows.forEach((r, n) => {
    const en = (r[iEn] ?? '').trim();
    const ja = (r[iJa] ?? '').trim();
    if (!en || !ja || seen.has(en.toLowerCase())) {
      skipped++;
      return;
    }
    seen.add(en.toLowerCase());
    words.push({ id: makeId(n), en, ja, order: words.length, seed: Math.random(), introducedOn: null });
  });
  return { ok: true, words, skipped };
}
