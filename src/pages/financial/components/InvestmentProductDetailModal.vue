<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { Button } from '@/components/ui/button'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import ValueDisplay from './ValueDisplay.vue'
import InvestmentProductAmountFormModal from './InvestmentProductAmountFormModal.vue'
import InvestmentProductFormModal from './InvestmentProductFormModal.vue'
import type {
  InvestmentProduct,
  InvestmentProductAmount,
  InvestmentProductAmountInput,
  InvestmentProductDetail,
} from '@/models/investment-product.model'
import type { InvestmentCurrencyUnit } from '@/models/investment-currency-unit.model'
import type { TradingAccount } from '@/models/trading-account.model'

/**
 * 投資商品の詳細モーダル。
 * 取得量の一覧と、取得量の登録・修正・削除、商品の編集・削除を行う。
 */
const props = defineProps<{
  /** 表示する商品 */
  product: InvestmentProduct
  /** 通貨単位一覧 */
  currencyUnitList: InvestmentCurrencyUnit[]
  /** カテゴリの候補 */
  categoryList: string[]
  /** 取得方式の候補 */
  typeList: string[]
  /** 取引口座一覧 */
  tradingAccountList: TradingAccount[]
}>()

const emit = defineEmits<{
  /** 閉じる操作を通知する */
  (e: 'close'): void
  /** 商品または取得量が変わったことを通知する */
  (e: 'changed'): void
  /** 商品を削除したことを通知する */
  (e: 'deleted'): void
}>()

/** 商品の詳細。未取得時は null */
const detail = ref<InvestmentProductDetail | null>(null)
/** 登録・削除の完了メッセージ */
const message = ref<string | null>(null)

/** 取得量モーダルの対象。閉じているときは null、新規登録なら amount が null */
const amountForm = ref<{ amount: InvestmentProductAmount | null } | null>(null)
/** 直前に登録した取得量。続けて登録するときの初期値に使う */
const previousInput = ref<InvestmentProductAmountInput | null>(null)
/** 商品の編集モーダルの表示状態 */
const productFormVisible = ref(false)
/** 削除の確認中の対象。確認していなければ null */
const deleting = ref<{ amount: InvestmentProductAmount } | 'product' | null>(null)
/** 削除の実行中かどうか */
const deleteBusy = ref(false)
/** 削除の失敗メッセージ */
const deleteErrorMessage = ref<string | null>(null)

const { loading, errorMessage, run } = useRequest('詳細の取得に失敗しました')

/** 表示中の商品の通貨単位 */
const currencyUnit = computed<InvestmentCurrencyUnit | null>(() => {
  const currencyUnitId = (detail.value ?? props.product).currencyUnitId
  return props.currencyUnitList.find((x) => x.id === currencyUnitId) ?? null
})

/** 削除の確認ダイアログの文言 */
const deleteDialog = computed(() => {
  if (deleting.value === null || detail.value === null) {
    return null
  }
  if (deleting.value === 'product') {
    return {
      title: '商品を削除しますか？',
      message: `「${detail.value.name}」と、取得済みの株価を削除します。元に戻せません。`,
    }
  }
  const { date, amount, price } = deleting.value.amount
  return {
    title: '取得量を削除しますか？',
    message: `${dayjs(date).format('YYYY-MM-DD')} の取得量 ${amount.toLocaleString()}（取得単価 ${price.toLocaleString()}）を削除します。元に戻せません。`,
  }
})

/** 商品の詳細を取得する */
async function reload(): Promise<void> {
  await run(
    () => financialApi.getInvestmentProductDetail(props.product.investmentProductId),
    (result) => {
      detail.value = result
    },
  )
}

/** 取得量の登録・修正モーダルを開く */
function openAmountForm(amount: InvestmentProductAmount | null): void {
  message.value = null
  amountForm.value = { amount }
}

/** 変更を画面へ反映し、呼び出し元へ通知する */
function applyChange(text: string): void {
  message.value = text
  void reload()
  emit('changed')
}

/** 取得量の登録・修正の完了 */
function onAmountSaved(input: InvestmentProductAmountInput): void {
  if (input.investmentProductAmountId === 0) {
    previousInput.value = input
  }
  amountForm.value = null
  applyChange('保存しました')
}

/** 商品の編集の完了 */
function onProductSaved(): void {
  productFormVisible.value = false
  applyChange('保存しました')
}

/** 削除の確認を始める */
function confirmDelete(target: { amount: InvestmentProductAmount } | 'product'): void {
  message.value = null
  deleteErrorMessage.value = null
  deleting.value = target
}

/** 確認中の対象を削除する */
async function executeDelete(): Promise<void> {
  const target = deleting.value
  if (target === null) {
    return
  }
  const { investmentProductId } = props.product
  deleteBusy.value = true
  deleteErrorMessage.value = null
  try {
    if (target === 'product') {
      await financialApi.postDeleteInvestmentProduct(investmentProductId)
    } else {
      await financialApi.postDeleteInvestmentProductAmount(
        investmentProductId,
        target.amount.investmentProductAmountId,
      )
    }
  } catch (err: unknown) {
    console.error('削除に失敗しました', err)
    deleteErrorMessage.value = '削除に失敗しました'
    return
  } finally {
    deleteBusy.value = false
  }
  deleting.value = null
  if (target === 'product') {
    emit('deleted')
  } else {
    applyChange('削除しました')
  }
}

onMounted(reload)
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="product.name"
      class="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
    >
      <div class="mb-4 flex items-center justify-between gap-3">
        <h3 class="text-lg font-semibold">{{ detail?.name ?? product.name }}</h3>
        <Button variant="outline" size="sm" @click="emit('close')">閉じる</Button>
      </div>
      <template v-if="detail">
        <div class="mb-3 flex flex-wrap gap-2">
          <Button size="sm" @click="openAmountForm(null)">取得量登録</Button>
          <Button variant="outline" size="sm" @click="productFormVisible = true">商品を編集</Button>
          <Button
            v-if="detail.investmentProductAmountList.length === 0"
            variant="outline"
            size="sm"
            @click="confirmDelete('product')"
          >
            商品を削除
          </Button>
        </div>
        <div v-if="message" role="status" class="mb-3 text-sm">
          <span class="text-green-500">{{ message }}</span>
          <span class="ml-2 text-xs text-muted-foreground"
            >資産推移と資産の合計には、次のデータ更新のあとに反映されます。</span
          >
        </div>
        <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-border">
          <table class="w-full min-w-[680px] text-sm">
            <thead class="bg-muted text-muted-foreground">
              <tr>
                <th class="w-[130px] px-2 py-1 text-left">証券口座</th>
                <th class="w-[110px] px-2 py-1 text-left">日付</th>
                <th class="w-[120px] px-2 py-1 text-left">取得単価</th>
                <th class="w-[100px] px-2 py-1 text-left">取得量</th>
                <th class="w-[120px] px-2 py-1 text-left">取得額</th>
                <th class="w-[140px] px-2 py-1 text-left">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in detail.investmentProductAmountList"
                :key="item.investmentProductAmountId"
                class="border-t border-border text-foreground"
              >
                <td class="px-2 py-1">
                  <img
                    :src="item.tradingAccountLogo"
                    :alt="item.tradingAccountName"
                    :title="item.tradingAccountName"
                    class="max-h-[30px] max-w-[100px]"
                  />
                </td>
                <td class="px-2 py-1">{{ dayjs(item.date).format('YYYY-MM-DD') }}</td>
                <td class="px-2 py-1">
                  <ValueDisplay
                    :value="item.price"
                    type="static-price"
                    :investment-currency-unit="currencyUnit"
                    :adjust-number-of-decimal-point="2"
                  />
                </td>
                <td class="px-2 py-1">{{ item.amount.toLocaleString() }}</td>
                <td class="px-2 py-1">
                  <ValueDisplay
                    :value="item.price * item.amount"
                    type="static-price"
                    :investment-currency-unit="currencyUnit"
                  />
                </td>
                <td class="space-x-2 whitespace-nowrap px-2 py-1">
                  <Button variant="outline" size="sm" @click="openAmountForm(item)">修正</Button>
                  <Button variant="outline" size="sm" @click="confirmDelete({ amount: item })">
                    削除
                  </Button>
                </td>
              </tr>
              <tr v-if="detail.investmentProductAmountList.length === 0">
                <td colspan="6" class="p-4 text-center text-muted-foreground">
                  取得量が登録されていません
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <RequestStatus
        class="mt-3"
        :loading="loading && detail === null"
        :error-message="errorMessage"
        @retry="reload"
      />
    </div>
  </div>

  <InvestmentProductAmountFormModal
    v-if="amountForm && detail"
    :product="detail"
    :amount="amountForm.amount"
    :previous-input="previousInput"
    :rate-list="detail.investmentProductRateList"
    :trading-account-list="tradingAccountList"
    @close="amountForm = null"
    @saved="onAmountSaved"
  />

  <InvestmentProductFormModal
    v-if="productFormVisible && detail"
    :product="detail"
    :currency-unit-list="currencyUnitList"
    :category-list="categoryList"
    :type-list="typeList"
    @close="productFormVisible = false"
    @saved="onProductSaved"
  />

  <ConfirmDialog
    v-if="deleteDialog"
    :title="deleteDialog.title"
    :message="deleteDialog.message"
    confirm-label="削除"
    :busy="deleteBusy"
    :error-message="deleteErrorMessage"
    @confirm="executeDelete"
    @cancel="deleting = null"
  />
</template>
