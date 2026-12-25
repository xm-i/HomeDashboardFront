<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { Button } from '@/components/ui/button'
import Panel from '@/components/common/Panel.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import { useRequest } from '@/composables/useRequest'
import ValueDisplay from './components/ValueDisplay.vue'
import InvestmentPortfolioChart from './components/InvestmentPortfolioChart.vue'
import InvestmentAssetTransitionChart from './components/InvestmentAssetTransitionChart.vue'
import InvestmentProductDetailModal from './components/InvestmentProductDetailModal.vue'
import InvestmentProductFormModal from './components/InvestmentProductFormModal.vue'
import { RATE_STALE_DAYS, isStale } from '@/lib/data-freshness'
import { financialApi } from '@/services/financial'
import { getInvestmentColors, jpyCurrencyId } from './utils/util'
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
/** 2 つのグラフで共通に使う、分類と商品の色 */
const investmentColors = computed(() =>
  getInvestmentColors(investmentProductList.value, investmentCurrencyUnitList.value),
)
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
    <div class="flex flex-wrap items-center gap-3">
      <!-- 表示モード切替 -->
      <SegmentedControl
        v-model="viewType"
        aria-label="表示の切り替え"
        :options="[
          { value: 'product', label: 'Product' },
          { value: 'account', label: 'Account' },
        ]"
      />
      <Button v-if="viewType === 'product'" @click="openAddProductModal">投資商品追加</Button>
      <span v-if="message" role="status" class="text-sm text-positive">{{ message }}</span>
    </div>

    <RequestStatus
      :loading="pageRequest.loading.value"
      :error-message="pageRequest.errorMessage.value"
      @retry="reload"
    />

    <!-- Product 表示 -->
    <template v-if="viewType === 'product'">
      <Panel>
        <dl class="flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt class="text-[13px] text-muted-foreground">評価額</dt>
            <dd class="text-2xl font-light">
              <ValueDisplay
                :value="totalValuation ?? NaN"
                type="static-price"
                :investment-currency-unit="yenCurrency"
              />
            </dd>
          </div>
          <div>
            <dt class="text-[13px] text-muted-foreground">収益額</dt>
            <dd class="text-2xl font-light">
              <ValueDisplay :value="totalProfit ?? NaN" :investment-currency-unit="yenCurrency" />
            </dd>
          </div>
          <div>
            <dt class="text-[13px] text-muted-foreground">収益率</dt>
            <dd class="text-2xl font-light">
              <ValueDisplay
                :value="rateOfReturn ?? NaN"
                type="percent"
                :investment-currency-unit="yenCurrency"
              />
            </dd>
          </div>
        </dl>
      </Panel>

      <div class="grid grid-cols-1 gap-3 md:gap-4 xl:grid-cols-2">
        <Panel>
          <!-- 横幅に合わせて高さも伸ばす -->
          <div class="relative aspect-square min-h-[380px] xl:min-h-[600px]">
            <div class="absolute inset-0">
              <InvestmentPortfolioChart
                :investment-product-list="investmentProductList"
                :investment-currency-unit-list="investmentCurrencyUnitList"
                :colors="investmentColors"
              />
            </div>
          </div>
        </Panel>
        <Panel>
          <div class="relative aspect-square min-h-[600px]">
            <div class="absolute inset-0">
              <InvestmentAssetTransitionChart :colors="investmentColors" />
            </div>
          </div>
        </Panel>
      </div>

      <!-- 投資商品テーブル -->
      <Panel class="overflow-x-auto p-2 md:p-3">
        <table class="data-table min-w-[680px]">
          <thead>
            <tr>
              <th>名前</th>
              <th class="w-[130px]">評価額</th>
              <th class="w-[130px]">現在値<br />取得平均単価</th>
              <th class="w-[130px]">損益額<br />(損益率)</th>
              <th class="w-[130px]">詳細</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in investmentProductList"
              :key="item.investmentProductId"
            >
              <td>{{ item.name }}</td>
              <td>
                <ValueDisplay
                  :value="item.latestRate * item.amount"
                  type="static-price-with-yen"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                />
              </td>
              <td>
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
                      ? 'text-warning'
                      : 'text-muted-foreground'
                  "
                  >{{ rateDateText(item) }}</span
                >
              </td>
              <td>
                <ValueDisplay
                  :value="(item.latestRate - item.averageRate) * item.amount"
                  :investment-currency-unit="currencyById(item.currencyUnitId)"
                /><br />
                <ValueDisplay :value="(item.latestRate / item.averageRate) * 100 - 100" type="percent" />
              </td>
              <td>
                <Button variant="secondary" size="sm" @click="openDetailModal(item)">詳細</Button>
              </td>
            </tr>
          </tbody>
        </table>
      </Panel>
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
            :aria-pressed="selectedAccountId === account.tradingAccountId"
            class="h-10 rounded-md px-3.5 text-left text-sm transition-colors"
            :class="
              selectedAccountId === account.tradingAccountId
                ? 'bg-accent text-foreground'
                : 'bg-card text-muted-foreground hover:text-foreground'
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
          <Panel class="flex flex-wrap items-center gap-x-10 gap-y-4">
            <img
              :src="selectedAccount.tradingAccountLogo"
              :title="selectedAccount.tradingAccountName"
              class="max-h-[60px] max-w-[200px]"
            />
            <dl class="flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <dt class="text-[13px] text-muted-foreground">評価額</dt>
                <dd class="text-2xl font-light">
                  <ValueDisplay
                    :value="selectedAccount.totalValuation"
                    type="static-price"
                    :investment-currency-unit="yenCurrency"
                  />
                </dd>
              </div>
              <div>
                <dt class="text-[13px] text-muted-foreground">収益額</dt>
                <dd class="text-2xl font-light">
                  <ValueDisplay :value="selectedAccount.totalProfit" :investment-currency-unit="yenCurrency" />
                </dd>
              </div>
              <div>
                <dt class="text-[13px] text-muted-foreground">収益率</dt>
                <dd class="text-2xl font-light">
                  <ValueDisplay
                    :value="selectedAccount.rateOfReturn"
                    type="percent"
                    :investment-currency-unit="yenCurrency"
                  />
                </dd>
              </div>
            </dl>
          </Panel>

          <h2 class="pt-2 text-base font-medium">サマリー</h2>
          <Panel class="overflow-x-auto p-2 md:p-3">
            <table class="data-table min-w-[820px]">
              <thead>
                <tr>
                  <th>名前</th>
                  <th class="w-[130px]">購入量</th>
                  <th class="w-[130px]">取得平均額</th>
                  <th class="w-[130px]">現在価格</th>
                  <th class="w-[130px]">評価額</th>
                  <th class="w-[130px]">損益額<br />(損益率)</th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="item in selectedAccount.tradingAccountDetailAmountSummaryList"
                  :key="item.investmentProductId"
                >
                  <tr
                    class="cursor-pointer transition-colors hover:bg-muted/60"
                    @click="onExpandChange(item.investmentProductId)"
                  >
                    <td>
                      <span v-if="item.tradingAccountCategoryDetailAmountList.length > 0" class="mr-1">{{
                        expandSet.has(item.investmentProductId) ? '▼' : '▶'
                      }}</span>
                      {{ item.name }}
                    </td>
                    <td>
                      <ValueDisplay :value="item.amount" type="amount" :adjust-number-of-decimal-point="4" />
                    </td>
                    <td>
                      <ValueDisplay
                        :value="item.averageRate"
                        type="static-price"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td>
                      <ValueDisplay
                        :value="item.latestRate"
                        type="static-price-with-yen"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td>
                      <ValueDisplay
                        :value="item.latestRate * item.amount"
                        type="static-price-with-yen"
                        :investment-currency-unit="currencyById(item.currencyUnitId)"
                      />
                    </td>
                    <td>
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
                      class="bg-muted/50"
                    >
                      <td class="pl-8">{{ child.tradingAccountCategoryName }}</td>
                      <td>
                        <ValueDisplay :value="child.amount" type="amount" :adjust-number-of-decimal-point="4" />
                      </td>
                      <td>
                        <ValueDisplay
                          :value="child.averageRate"
                          type="static-price"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td>
                        <ValueDisplay
                          :value="item.latestRate"
                          type="static-price-with-yen"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td>
                        <ValueDisplay
                          :value="item.latestRate * child.amount"
                          type="static-price-with-yen"
                          :investment-currency-unit="currencyById(item.currencyUnitId)"
                        />
                      </td>
                      <td>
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
          </Panel>

          <h2 class="pt-2 text-base font-medium">履歴</h2>
          <Panel class="overflow-x-auto p-2 md:p-3">
            <table class="data-table min-w-[920px]">
              <thead>
                <tr>
                  <th class="w-[130px]">預り区分</th>
                  <th>名前</th>
                  <th class="w-[130px]">日付</th>
                  <th class="w-[130px]">取得単価</th>
                  <th class="w-[130px]">取得量</th>
                  <th class="w-[130px]">取得額</th>
                  <th class="w-[130px]">現在価格<br />損益額<br />(損益率)</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, index) in selectedAccount.tradingAccountDetailAmountList"
                  :key="index"
                >
                  <td>{{ item.tradingAccountCategoryName }}</td>
                  <td>{{ item.investmentProductName }}</td>
                  <td>{{ dayjs(item.date).format('YYYY-MM-DD') }}</td>
                  <td>
                    <ValueDisplay
                      :value="item.price"
                      type="static-price"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                      :adjust-number-of-decimal-point="2"
                    />
                  </td>
                  <td>{{ item.amount.toLocaleString() }}</td>
                  <td>
                    <ValueDisplay
                      :value="item.price * item.amount"
                      type="static-price"
                      :investment-currency-unit="currencyById(item.currencyUnitId)"
                    />
                  </td>
                  <td>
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
          </Panel>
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
