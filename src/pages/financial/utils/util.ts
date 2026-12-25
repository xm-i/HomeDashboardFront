import Highcharts from 'highcharts'
import { getHighChartsColor, neutralChartColor } from '@/lib/highcharts'
import type { InvestmentCurrencyUnit } from '@/models/investment-currency-unit.model'
import type { InvestmentProduct } from '@/models/investment-product.model'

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

/** 投資のグラフの色 */
export interface InvestmentColors {
  /** 分類の並び（金額の大きい順）と色 */
  categories: Map<string, string>
  /** 商品 ID ごとの色 */
  products: Map<number, string>
}

/**
 * 同じ分類の中で index 番目に金額の大きい商品を、白へ近づける割合。
 * 目に付きやすい上位ほど差を大きくする（0、0.22、0.39、0.50、0.59 …）。
 */
const tintOf = (index: number): number => 0.8 * (1 - 0.72 ** index)

/**
 * 投資のグラフの色を決める。保有割合と資産推移で同じ商品が同じ色になるように、両方でこの結果を使う。
 * - 分類ごとに別の色を、金額の大きい順に見分けやすいものから割り当てる。
 * - 同じ分類の商品は同じ系統の色にし、金額の小さいものほど明るくする。
 * @param products 投資商品の一覧
 * @param currencyUnits 通貨単位の一覧（円換算に使う）
 */
export function getInvestmentColors(
  products: InvestmentProduct[],
  currencyUnits: InvestmentCurrencyUnit[],
): InvestmentColors {
  const groups = new Map<string, { id: number; value: number }[]>()
  for (const x of products) {
    if (x.amount === 0) {
      continue
    }
    const rate = currencyUnits.find((unit) => unit.id === x.currencyUnitId)?.latestRate ?? 0
    const group = groups.get(x.category) ?? []
    group.push({ id: x.investmentProductId, value: x.amount * x.latestRate * rate })
    groups.set(x.category, group)
  }

  const totalOf = (items: { value: number }[]): number => items.reduce((s, x) => s + x.value, 0)
  const result: InvestmentColors = { categories: new Map(), products: new Map() }
  const white = Highcharts.color('#FFFFFF')
  ;[...groups.entries()]
    .sort((a, b) => totalOf(b[1]) - totalOf(a[1]))
    .forEach(([category, items], categoryIndex) => {
      const base = getHighChartsColor(categoryIndex)
      result.categories.set(category, base)
      items
        .sort((a, b) => b.value - a.value)
        .forEach((x, index) => {
          result.products.set(x.id, Highcharts.color(base).tweenTo(white, tintOf(index)) as string)
        })
    })
  return result
}
