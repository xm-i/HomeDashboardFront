/** 財務データの最終日（いつのデータまで取得できているか） */
export interface LatestDataDates {
  /** 家計簿の資産の最終日 */
  assetDate: string | null
  /** 株価の最終日（保有中の商品のうち、最も遅れているもの） */
  investmentRateDate: string | null
  /** 為替レートの最終日（保有中の商品の通貨のうち、最も遅れているもの） */
  currencyRateDate: string | null
}
