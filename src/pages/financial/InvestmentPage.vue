<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { Button } from '@/components/ui/button'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import ValueDisplay from './components/ValueDisplay.vue'
import InvestmentPortfolioChart from './components/InvestmentPortfolioChart.vue'
import InvestmentAssetTransitionChart from './components/InvestmentAssetTransitionChart.vue'
import InvestmentProductDetailModal from './components/InvestmentProductDetailModal.vue'
import InvestmentProductFormModal from './components/InvestmentProductFormModal.vue'
import { RATE_STALE_DAYS, isStale } from '@/lib/data-freshness'
import { financialApi } from '@/services/financial'
import { jpyCurrencyId } from './utils/util'
import type { InvestmentProduct } from '@/models/investment-product.model'
import type { InvestmentCurrencyUnit } from '@/models/investment-currency-unit.model'
import type { TradingAccount } from '@/models/trading-account.model'
import type { TradingAccountDetail } from '@/models/trading-account-detail.model'

/**
 * 投資ページ。
 * Angular 版 `InvestmentComponent` を移植する。
 * - Product / Account の 2 つの表示モードを持つ。
 * - 投資商品の追加と、詳細表示（取得量の登録・修正・削除、商品の編集・削除）をモーダルで行う。
 */

/** サマリー付きの口座詳細 */
interface TradingAccountDetailWithSummary extends TradingAccountDetail {
  totalValuation: number
  totalProfit: number
  rateOfReturn: number
}

/** 表示モード */
const viewType = ref<'product' | 'account'>('product')

/** 通貨単位一覧 */
const investmentCurrencyUnitList = ref<InvestmentCurrencyUnit[]>([])
/** 日本円単位 */
const yenCurrency = ref<InvestmentCurrencyUnit | null>(null)
/** 投資商品一覧 */
const investmentProductList = ref<InvestmentProduct[]>([])
/** 評価額 */
const totalValuation = ref<number | null>(null)
/** 収益率 */
const rateOfReturn = ref<number | null>(null)
/** 収益額 */
const totalProfit = ref<number | null>(null)
/** 投資商品タイプ一覧 */
const investmentProductTypeList = ref<string[]>([])
/** 投資商品カテゴリ一覧 */
const investmentProductCategoryList = ref<string[]>([])
/** 取引口座一覧 */
const tradingAccountList = ref<TradingAccount[]>([])

/** 登録・削除の完了メッセージ */
const message = ref<string | null>(null)

/** 通貨単位 ID から単位を取得する（Angular firstOrDefaultPipe 相当） */
function currencyById(id: number): InvestmentCurrencyUnit | null {
  return investmentCurrencyUnitList.value.find((x) => x.id === id) ?? null
}

/** 投資商品追加モーダルの表示状態 */
const addProductModalVisible = ref(false)

/** 詳細モーダルを表示中の投資商品 */
const viewingProduct = ref<InvestmentProduct | null>(null)

// ---- 口座表示 ----
const selectedAccountId = ref<number | null>(null)
const selectedAccount = ref<TradingAccountDetailWithSummary | null>(null)
const expandSet = reactive<Set<number>>(new Set())

/** ページ全体の取得状態 */
const pageRequest = useRequest('投資情報の取得に失敗しました')
/** 口座詳細の取得状態 */
const accountRequest = useRequest('口座詳細の取得に失敗しました')

/** 投資商品一覧を取得し、サマリーを算出する */
async function getInvestmentProductList(): Promise<void> {
  investmentProductList.value = (await financialApi.getInvestmentProductList()) ?? []
  const list = investmentProductList.value
  totalValuation.value = list.reduce(
    (s, x) => s + x.latestRate * x.amount * (currencyById(x.currencyUnitId)?.latestRate ?? 0),
    0,
  )
  totalProfit.value = list.reduce(
    (s, x) =>
      s + (x.latestRate - x.averageRate) * x.amount * (currencyById(x.currencyUnitId)?.latestRate ?? 0),
    0,
  )
  rateOfReturn.value =
    (totalProfit.value / (totalValuation.value - totalProfit.value)) * 100
}

/** 口座詳細を取得し、サマリーを算出する */
async function getTradingAccountDetail(accountId: number): Promise<void> {
  await accountRequest.run(() => financialApi.getTradingAccountDetail(accountId), showAccountDetail)
}

/** 口座詳細のサマリーを算出して表示する */
function showAccountDetail(result: TradingAccountDetail): void {
  const detail = result as TradingAccountDetailWithSummary
  const list = detail.tradingAccountDetailAmountSummaryList
  detail.totalValuation = list.reduce(
    (s, x) => s + x.latestRate * x.amount * (currencyById(x.currencyUnitId)?.latestRate ?? 0),
    0,
  )
  detail.totalProfit = list.reduce(
    (s, x) =>
      s + (x.latestRate - x.averageRate) * x.amount * (currencyById(x.currencyUnitId)?.latestRate ?? 0),
    0,
  )
  detail.rateOfReturn = (detail.totalProfit / (detail.totalValuation - detail.totalProfit)) * 100
  selectedAccount.value = detail
  expandSet.clear()
}

/** 口座選択の変更ハンドラ */
function onAccountChange(id: number): void {
  selectedAccountId.value = id
  void getTradingAccountDetail(id)
}

/** 追加モーダルを開く */
function openAddProductModal(): void {
  message.value = null
  addProductModalVisible.value = true
}

/** 投資商品の追加完了 */
function onProductAdded(): void {
  addProductModalVisible.value = false
  message.value = '商品を登録しました'
  void reload()
}

/** 詳細モーダルを開く */
function openDetailModal(product: InvestmentProduct): void {
  message.value = null
  viewingProduct.value = product
}

/** 詳細モーダルで登録内容が変わったので、一覧と口座詳細へ反映する */
function onProductChanged(): void {
  void reload()
  if (selectedAccountId.value !== null) {
    void getTradingAccountDetail(selectedAccountId.value)
  }
}

/** 投資商品の削除完了 */
function onProductDeleted(): void {
  viewingProduct.value = null
  message.value = '商品を削除しました'
  void reload()
}

/** 最新レートがいつのものかの表示文言 */
function rateDateText(product: InvestmentProduct): string {
  const date = product.latestRateDate
    ? `${dayjs(product.latestRateDate).format('M/D')} 時点`
    : '株価は未取得'
  return product.enable ? date : `${date}（取得停止中）`
}

/** 展開状態を切り替える */
function onExpandChange(id: number): void {
  if (expandSet.has(id)) {
    expandSet.delete(id)
  } else {
    expandSet.add(id)
  }
}

/** ページの表示に必要な情報をまとめて取得する */
async function loadPage(): Promise<void> {
  investmentCurrencyUnitList.value = (await financialApi.getInvestmentCurrencyUnitList()) ?? []
  yenCurrency.value = investmentCurrencyUnitList.value.find((x) => x.id === jpyCurrencyId) ?? null
  await getInvestmentProductList()
  investmentProductTypeList.value = (await financialApi.getInvestmentProductTypeList()) ?? []
  investmentProductCategoryList.value =
    (await financialApi.getInvestmentProductCategoryList()) ?? []
  tradingAccountList.value = (await financialApi.getTradingAccountList()) ?? []
}

/** 投資情報を取得する */
async function reload(): Promise<void> {
  await pageRequest.run(loadPage, () => {})
}

onMounted(reload)
</script>

<template>
  <div class="space-y-4">
    <!-- 表示モード切替 -->
    <div class="inline-flex overflow-hidden rounded-md border border-border">
      <button
        type="button"
        class="px-3 py-1 text-sm"
        :class="viewType === 'product' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'"
        @click="viewType = 'product'"
      >
        Product
      </button>
      <button
        type="button"
        class="px-3 py-1 text-sm"
        :class="viewType === 'account' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'"
        @click="viewType = 'account'"
      >
        Account
      </button>
    </div>

    <span v-if="message" role="status" class="ml-2 text-sm text-green-500">{{ message }}</span>

    <RequestStatus
      :loading="pageRequest.loading.value"
      :error-message="pageRequest.errorMessage.value"
      @retry="reload"
    />

    <!-- Product 表示 -->
    <template v-if="viewType === 'product'">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <Button @click="openAddProductModal">投資商品追加</Button>
        <div class="flex flex-col gap-1 text-sm">
          <div>
            収益額:
            <ValueDisplay :value="totalProfit ?? NaN" :investment-currency-unit="yenCurrency" />
          </div>
          <div>
            収益率:
            <ValueDisplay :value="rateOfReturn ?? NaN" type="percent" :investment-currency-unit="yenCurrency" />
          </div>
          <div>
            評価額:
            <ValueDisplay
              :value="totalValuation ?? NaN"
              type="static-price"
              :investment-currency-unit="yenCurrency"
            />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div class="aspect-square">
          <InvestmentPortfolioChart
            :investment-product-list="investmentProductList"
            :investment-currency-unit-list="investmentCurrencyUnitList"
          />
        </div>
        <div class="aspect-square">
          <InvestmentAssetTransitionChart />
        </div>
      </div>

      <!-- 投資商品テーブル -->
      <div class="overflow-x-auto rounded-lg border border-border">
        <table class="w-full min-w-[680px] text-sm">
          <thead class="bg-muted text-muted-foreground">
            <tr>
              <th class="px-2 py-1 text-left">名前</th>
              <th class="w-[130px] px-2 py-1 text-left">評価額</th>
              <th class="w-[130px] px-2 py-1 text-left">現在値<br />取得平均単価</th>
              <th class="w-[130px] px-2 py-1 text-left">損益額<br />(損益率)</th>
              <th class="w-[130px] px-2 py-1 text-left">詳細</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in investmentProductList"
              :key="item.investmentProductId"
              class="border-t border-border text-foreground"
            >
              <td class="px-2 py-1">{{ item.name }}</td>
              <td class="px-2 py-1">
                <ValueDisplay
                  :value="item.latestRate * item.amount"
                  type="static-price-with-yen"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                />
              </td>
              <td class="px-2 py-1">
                <ValueDisplay
                  :value="item.latestRate"
                  type="static-price"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                /><br />
                <ValueDisplay
                  :value="item.averageRate"
                  type="static-price"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                  :adjust-number-of-decimal-point="2"
                /><br />
                <span
                  class="text-xs"
                  :class="
                    item.enable && isStale(item.latestRateDate, RATE_STALE_DAYS)
                      ? 'text-amber-400'
                      : 'text-muted-foreground'
                  "
                  >{{ rateDateText(item) }}</span
                >
              </td>
              <td class="px-2 py-1">
                <ValueDisplay
                  :value="(item.latestRate - item.averageRate) * item.amount"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                /><br />
                <ValueDisplay :value="(item.latestRate / item.averageRate) * 100 - 100" type="percent" />
              </td>
              <td class="px-2 py-1">
                <Button size="sm" @click="openDetailModal(item)">詳細</Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- Account 表示 -->
    <template v-else>
      <div class="flex flex-col gap-4 xl:flex-row">
        <!-- 口座選択 -->
        <div class="flex flex-row flex-wrap gap-2 xl:w-48 xl:flex-col">
          <button
            v-for="account in tradingAccountList"
            :key="account.tradingAccountId"
            type="button"
            class="rounded-md border border-border px-3 py-1 text-sm"
            :class="
              selectedAccountId === account.tradingAccountId
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground'
            "
            @click="onAccountChange(account.tradingAccountId)"
          >
            {{ account.name }}
          </button>
        </div>

        <RequestStatus
          :loading="accountRequest.loading.value"
          :error-message="accountRequest.errorMessage.value"
          @retry="selectedAccountId !== null && getTradingAccountDetail(selectedAccountId)"
        />

        <!-- 口座詳細 -->
        <div v-if="selectedAccount" class="min-w-0 flex-1 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <img
              :src="selectedAccount.tradingAccountLogo"
              :title="selectedAccount.tradingAccountName"
              class="max-h-[60px] max-w-[200px]"
            />
            <div class="flex flex-col gap-1 text-sm">
              <div>
                収益額:
                <ValueDisplay :value="selectedAccount.totalProfit" :investment-currency-unit="yenCurrency" />
              </div>
              <div>
                収益率:
                <ValueDisplay
                  :value="selectedAccount.rateOfReturn"
                  type="percent"
                  :investment-currency-unit="yenCurrency"
                />
              </div>
              <div>
                評価額:
                <ValueDisplay
                  :value="selectedAccount.totalValuation"
                  type="static-price"
                  :investment-currency-unit="yenCurrency"
                />
              </div>
            </div>
          </div>

          <h2 class="text-lg font-semibold">サマリー</h2>
          <div class="overflow-x-auto rounded-lg border border-border">
            <table class="w-full min-w-[680px] text-sm">
              <thead class="bg-muted text-muted-foreground">
                <tr>
                  <th class="px-2 py-1 text-left">名前</th>
                  <th class="w-[130px] px-2 py-1 text-left">購入量</th>
                  <th class="w-[130px] px-2 py-1 text-left">取得平均額</th>
                  <th class="w-[130px] px-2 py-1 text-left">現在価格</th>
                  <th class="w-[130px] px-2 py-1 text-left">評価額</th>
                  <th class="w-[130px] px-2 py-1 text-left">損益額<br />(損益率)</th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="item in selectedAccount.tradingAccountDetailAmountSummaryList"
                  :key="item.investmentProductId"
                >
                  <tr
                    class="cursor-pointer border-t border-border text-foreground"
                    @click="onExpandChange(item.investmentProductId)"
                  >
                    <td class="px-2 py-1">
                      <span v-if="item.tradingAccountCategoryDetailAmountList.length > 0" class="mr-1">{{
                        expandSet.has(item.investmentProductId) ? '▼' : '▶'
                      }}</span>
                      {{ item.name }}
                    </td>
                    <td class="px-2 py-1">
                      <ValueDisplay :value="item.amount" type="amount" :adjust-number-of-decimal-point="4" />
                    </td>
                    <td class="px-2 py-1">
                      <ValueDisplay
                        :value="item.averageRate"
                        type="static-price"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td class="px-2 py-1">
                      <ValueDisplay
                        :value="item.latestRate"
                        type="static-price-with-yen"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td class="px-2 py-1">
                      <ValueDisplay
                        :value="item.latestRate * item.amount"
                        type="static-price-with-yen"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td class="px-2 py-1">
                      <ValueDisplay
                        :value="(item.latestRate - item.averageRate) * item.amount"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      /><br />
                      <ValueDisplay :value="(item.latestRate / item.averageRate) * 100 - 100" type="percent" />
                    </td>
                  </tr>
                  <template v-if="expandSet.has(item.investmentProductId)">
                    <tr
                      v-for="child in item.tradingAccountCategoryDetailAmountList"
                      :key="child.tradingAccountCategoryName"
                      class="border-t border-border bg-muted/30 text-foreground"
                    >
                      <td class="px-2 py-1 pl-8">{{ child.tradingAccountCategoryName }}</td>
                      <td class="px-2 py-1">
                        <ValueDisplay :value="child.amount" type="amount" :adjust-number-of-decimal-point="4" />
                      </td>
                      <td class="px-2 py-1">
                        <ValueDisplay
                          :value="child.averageRate"
                          type="static-price"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td class="px-2 py-1">
                        <ValueDisplay
                          :value="item.latestRate"
                          type="static-price-with-yen"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td class="px-2 py-1">
                        <ValueDisplay
                          :value="item.latestRate * child.amount"
                          type="static-price-with-yen"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td class="px-2 py-1">
                        <ValueDisplay
                          :value="(item.latestRate - child.averageRate) * child.amount"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        /><br />
                        <ValueDisplay :value="(item.latestRate / child.averageRate) * 100 - 100" type="percent" />
                      </td>
                    </tr>
                  </template>
                </template>
              </tbody>
            </table>
          </div>

          <h2 class="text-lg font-semibold">履歴</h2>
          <div class="overflow-x-auto rounded-lg border border-border">
            <table class="w-full min-w-[680px] text-sm">
              <thead class="bg-muted text-muted-foreground">
                <tr>
                  <th class="w-[130px] px-2 py-1 text-left">預り区分</th>
                  <th class="px-2 py-1 text-left">名前</th>
                  <th class="w-[130px] px-2 py-1 text-left">日付</th>
                  <th class="w-[130px] px-2 py-1 text-left">取得単価</th>
                  <th class="w-[130px] px-2 py-1 text-left">取得量</th>
                  <th class="w-[130px] px-2 py-1 text-left">取得額</th>
                  <th class="w-[130px] px-2 py-1 text-left">現在価格<br />損益額<br />(損益率)</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, index) in selectedAccount.tradingAccountDetailAmountList"
                  :key="index"
                  class="border-t border-border text-foreground"
                >
                  <td class="px-2 py-1">{{ item.tradingAccountCategoryName }}</td>
                  <td class="px-2 py-1">{{ item.investmentProductName }}</td>
                  <td class="px-2 py-1">{{ dayjs(item.date).format('YYYY-MM-DD') }}</td>
                  <td class="px-2 py-1">
                    <ValueDisplay
                      :value="item.price"
                      type="static-price"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                      :adjust-number-of-decimal-point="2"
                    />
                  </td>
                  <td class="px-2 py-1">{{ item.amount.toLocaleString() }}</td>
                  <td class="px-2 py-1">
                    <ValueDisplay
                      :value="item.price * item.amount"
                      type="static-price"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                    />
                  </td>
                  <td class="px-2 py-1">
                    <ValueDisplay
                      :value="item.latestRate * item.amount"
                      type="static-price"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                    /><br />
                    <ValueDisplay
                      :value="(item.latestRate - item.price) * item.amount"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                    /><br />
                    <ValueDisplay :value="(item.latestRate / item.price) * 100 - 100" type="percent" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <InvestmentProductFormModal
      v-if="addProductModalVisible"
      :product="null"
      :currency-unit-list="investmentCurrencyUnitList"
      :category-list="investmentProductCategoryList"
      :type-list="investmentProductTypeList"
      @close="addProductModalVisible = false"
      @saved="onProductAdded"
    />

    <InvestmentProductDetailModal
      v-if="viewingProduct"
      :product="viewingProduct"
      :currency-unit-list="investmentCurrencyUnitList"
      :category-list="investmentProductCategoryList"
      :type-list="investmentProductTypeList"
      :trading-account-list="tradingAccountList"
      @close="viewingProduct = null"
      @changed="onProductChanged"
      @deleted="onProductDeleted"
    />
  </div>
</template>
