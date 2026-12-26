import { dayToDate } from './schedule';

/**
 * 日数（整数）を「12月26日(土)」のような文字列にする。
 * dayIndex で時差補正済みなので、ここでは UTC として変換するとずれない。
 */
export function formatDay(day: number, options: Intl.DateTimeFormatOptions): string {
  return dayToDate(day).toLocaleDateString('ja-JP', { timeZone: 'UTC', ...options });
}
