import dayjs from 'dayjs'

/** 家計簿のデータがこの日数より古ければ、取得が止まっているとみなす（取得は毎日） */
export const ASSET_STALE_DAYS = 2

/** 株価・為替がこの日数より古ければ、取得が止まっているとみなす（土日や年末年始の休場を除くため長めに取る） */
export const RATE_STALE_DAYS = 7

/**
 * データの最終日が古すぎるかどうかを判定する。
 * @param date データの最終日。まだデータがなければ null
 * @param days 許容する日数
 */
export function isStale(date: string | null | undefined, days: number): boolean {
  if (!date) {
    return false
  }
  return dayjs().startOf('day').diff(dayjs(date), 'day') > days
}
