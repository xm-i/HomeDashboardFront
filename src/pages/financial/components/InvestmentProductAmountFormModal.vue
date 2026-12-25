<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue'
import dayjs from 'dayjs'
import { Button } from '@/components/ui/button'
import { financialApi } from '@/services/financial'
import type {
  InvestmentProduct,
  InvestmentProductAmount,
  InvestmentProductAmountInput,
  InvestmentProductRate,
} from '@/models/investment-product.model'
import type { TradingAccount } from '@/models/trading-account.model'

/**
 * 取得量の登録・修正モーダル。
 * 表示・非表示は呼び出し側が v-if で切り替え、開くたびに入力を初期化する。
 */
const props = defineProps<{
  /** 対象の商品 */
  product: InvestmentProduct
  /** 修正する取得量。新規登録なら null */
  amount: InvestmentProductAmount | null
  /** 直前に登録した内容。続けて登録するときに、取得量以外を引き継ぐ */
  previousInput: InvestmentProductAmountInput | null
  /** 株価の履歴。新規登録で日付を選んだときに取得単価へ入れる */
  rateList: InvestmentProductRate[]
  /** 取引口座一覧 */
  tradingAccountList: TradingAccount[]
}>()

const emit = defineEmits<{
  /** 閉じる操作を通知する */
  (e: 'close'): void
  /** 登録・更新が終わったことを通知する */
  (e: 'saved', input: InvestmentProductAmountInput): void
}>()

const initial = props.amount ?? props.previousInput
const form = reactive({
  tradingAccountId: initial?.tradingAccountId ?? null,
  tradingAccountCategoryId: initial?.tradingAccountCategoryId ?? null,
  date: initial ? dayjs(initial.date).format('YYYY-MM-DD') : '',
  amount: props.amount ? String(props.amount.amount) : '',
  price: initial ? String(initial.price) : '',
})

/** 入力欄とラベルを結び付ける ID の接頭辞 */
const id = useId()
/** 保存中かどうか */
const saving = ref(false)
/** 失敗時のメッセージ */
const errorMessage = ref<string | null>(null)

/** 入力文字列を数値にする。桁区切りのカンマは無視し、数値でなければ null */
function parseNumber(text: string): number | null {
  const normalized = text.replace(/,/g, '').trim()
  const value = Number(normalized)
  return normalized === '' || !Number.isFinite(value) ? null : value
}

const amountValue = computed(() => parseNumber(form.amount))
const priceValue = computed(() => parseNumber(form.price))

/** 選択中の取引口座 */
const selectedTradingAccount = computed<TradingAccount | null>(
  () => props.tradingAccountList.find((x) => x.tradingAccountId === form.tradingAccountId) ?? null,
)

// 取引口座の変更で既定の預り区分を設定する
watch(
  () => form.tradingAccountId,
  () => {
    form.tradingAccountCategoryId =
      selectedTradingAccount.value?.tradingAccountCategories.find((x) => x.defaultFlag)
        ?.tradingAccountCategoryId ?? null
  },
)

// 新規登録では、日付の変更でその日の株価を取得単価へ入れる。
// 修正では、入力済みの取得単価を勝手に書き換えない。
watch(
  () => form.date,
  (date) => {
    if (props.amount !== null || !date) {
      return
    }
    const rate = props.rateList.find((x) => dayjs(x.date).format('YYYY-MM-DD') === date)?.rate
    if (rate !== undefined) {
      form.price = String(rate)
    }
  },
)

/** 送信する内容。入力がそろっていなければ null */
const input = computed<InvestmentProductAmountInput | null>(() => {
  if (
    form.tradingAccountId === null ||
    form.tradingAccountCategoryId === null ||
    form.date === '' ||
    amountValue.value === null ||
    priceValue.value === null
  ) {
    return null
  }
  return {
    investmentProductId: props.product.investmentProductId,
    investmentProductAmountId: props.amount?.investmentProductAmountId ?? 0,
    tradingAccountId: form.tradingAccountId,
    tradingAccountCategoryId: form.tradingAccountCategoryId,
    date: form.date,
    amount: amountValue.value,
    price: priceValue.value,
  }
})

/** 入力内容を保存する */
async function save(): Promise<void> {
  const value = input.value
  if (value === null) {
    return
  }
  saving.value = true
  errorMessage.value = null
  try {
    await financialApi.postRegisterInvestmentProductAmount(value)
    emit('saved', value)
  } catch (err: unknown) {
    console.error('取得量の保存に失敗しました', err)
    errorMessage.value = '保存に失敗しました'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="emit('close')"
  >
    <div class="max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg">
      <h3 class="mb-2 text-lg font-semibold">{{ amount ? '取得量の修正' : '取得量の登録' }}</h3>
      <div class="mb-3 text-sm text-muted-foreground">{{ product.name }}</div>
      <form class="flex flex-col gap-3" @submit.prevent="save">
        <div class="flex items-center gap-3">
          <label :for="`${id}-account`" class="w-28 text-sm text-muted-foreground">口座</label>
          <select
            :id="`${id}-account`"
            v-model="form.tradingAccountId"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option :value="null" disabled>選択してください</option>
            <option
              v-for="item in tradingAccountList"
              :key="item.tradingAccountId"
              :value="item.tradingAccountId"
            >
              {{ item.name }}
            </option>
          </select>
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-category`" class="w-28 text-sm text-muted-foreground">預り区分</label>
          <select
            :id="`${id}-category`"
            v-model="form.tradingAccountCategoryId"
            :disabled="!selectedTradingAccount"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground disabled:opacity-50"
          >
            <option :value="null" disabled>選択してください</option>
            <option
              v-for="category in selectedTradingAccount?.tradingAccountCategories ?? []"
              :key="category.tradingAccountCategoryId"
              :value="category.tradingAccountCategoryId"
            >
              {{ category.tradingAccountCategoryName }}
            </option>
          </select>
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-date`" class="w-28 text-sm text-muted-foreground">取得量変更日</label>
          <input
            :id="`${id}-date`"
            v-model="form.date"
            type="date"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-amount`" class="w-28 text-sm text-muted-foreground">取得量</label>
          <input
            :id="`${id}-amount`"
            v-model="form.amount"
            type="text"
            placeholder="100"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-price`" class="w-28 text-sm text-muted-foreground">取得単価</label>
          <input
            :id="`${id}-price`"
            v-model="form.price"
            type="text"
            placeholder="16.516"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
        <div class="text-sm text-muted-foreground">
          金額 : {{ ((amountValue ?? 0) * (priceValue ?? 0)).toLocaleString() }}
        </div>
        <p v-if="errorMessage" role="alert" class="text-sm text-red-400">{{ errorMessage }}</p>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" @click="emit('close')">キャンセル</Button>
          <Button type="submit" :disabled="input === null || saving">
            {{ amount ? '保存' : '登録' }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
