import { getHighChartsColor, neutralChartColor } from '@/lib/highcharts'

/**
 * Financial（家計簿・投資）ページ専用のユーティリティと定数。
 * Angular 版 `pages/financial/utils/util.ts` および `constants/constants.ts` から移植。
 */

/** 日本円の通貨単位 ID（Angular 版 `jpyCurrencyId`） */
export const jpyCurrencyId = 1

/**
 * マネーフォワードの取引大カテゴリごとの色（highChartsColors の番号）。
 * 金額が大きくなりやすい分類に、見分けやすい前半の色を割り当てる。
 */
const largeCategoryColorIndexes: Record<string, number> = {
  住宅: 0,
  食費: 1,
  '水道・光熱費': 2,
  '趣味・娯楽': 3,
  通信費: 4,
  日用品: 5,
  '健康・医療': 6,
  特別な支出: 7,
  保険: 8,
  交際費: 9,
  交通費: 10,
  '教養・教育': 11,
  '衣服・美容': 12,
  '税・社会保障': 13,
  自動車: 14,
}

/**
 * 取引の大カテゴリの色を取得する。画面や期間が変わっても、同じ分類は同じ色になる。
 * 「その他」「未分類」など、割り当てのない分類は灰色にする。
 * @param category 大カテゴリ名
 */
export function getLargeCategoryColor(category: string): string {
  const index = largeCategoryColorIndexes[category]
  return index === undefined ? neutralChartColor : getHighChartsColor(index)
}
