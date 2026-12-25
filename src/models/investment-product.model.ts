/** 投資商品 */
export interface InvestmentProduct {
  investmentProductId: number
  name: string
  type: string
  category: string
  key: string
  enable: boolean
  currencyUnitId: number
  /** 最新レート（株価を一度も取得していなければ平均取得単価） */
  latestRate: number
  /** 最新レートの日付（株価を一度も取得していなければ null） */
  latestRateDate: string | null
  amount: number
  averageRate: number
}

/** 投資商品の詳細（保有量・レート履歴付き） */
export interface InvestmentProductDetail extends InvestmentProduct {
  investmentProductAmountList: InvestmentProductAmount[]
  investmentProductRateList: InvestmentProductRate[]
}

/** 投資商品の保有量明細 */
export interface InvestmentProductAmount {
  investmentProductId: number
  investmentProductAmountId: number
  tradingAccountId: number
  tradingAccountCategoryId: number
  tradingAccountCategoryName: string
  tradingAccountLogo: string
  tradingAccountName: string
  date: string
  amount: number
  price: number
}

/** 投資商品の登録・更新の入力 */
export interface InvestmentProductInput {
  /** 更新対象の ID。新規登録なら 0 */
  investmentProductId: number
  name: string
  type: string
  category: string
  currencyUnitId: number
  key: string
  /** 株価の取得対象とするか */
  enable: boolean
}

/** 投資商品の保有量の登録・更新の入力 */
export interface InvestmentProductAmountInput {
  investmentProductId: number
  /** 更新対象の ID。新規登録なら 0 */
  investmentProductAmountId: number
  tradingAccountId: number
  tradingAccountCategoryId: number
  /** "YYYY-MM-DD" 形式 */
  date: string
  amount: number
  price: number
}

/** 投資商品のレート履歴 */
export interface InvestmentProductRate {
  date: string
  rate: number
}
