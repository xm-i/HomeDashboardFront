<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import { Button } from '@/components/ui/button'
import { financialApi } from '@/services/financial'
import type { InvestmentProduct } from '@/models/investment-product.model'
import type { InvestmentCurrencyUnit } from '@/models/investment-currency-unit.model'

/**
 * 投資商品の登録・編集モーダル。
 * 表示・非表示は呼び出し側が v-if で切り替え、開くたびに入力を初期化する。
 */
const props = defineProps<{
  /** 編集する商品。新規登録なら null */
  product: InvestmentProduct | null
  /** 通貨単位一覧 */
  currencyUnitList: InvestmentCurrencyUnit[]
  /** カテゴリの候補 */
  categoryList: string[]
  /** 取得方式の候補 */
  typeList: string[]
}>()

const emit = defineEmits<{
  /** 閉じる操作を通知する */
  (e: 'close'): void
  /** 登録・更新が終わったことを通知する */
  (e: 'saved'): void
}>()

const form = reactive({
  name: props.product?.name ?? '',
  category: props.product?.category ?? '',
  type: props.product?.type ?? '',
  currencyUnitId: props.product?.currencyUnitId ?? null,
  key: props.product?.key ?? '',
  enable: props.product?.enable ?? true,
})

/** 入力欄とラベルを結び付ける ID の接頭辞 */
const id = useId()
/** 保存中かどうか */
const saving = ref(false)
/** 失敗時のメッセージ */
const errorMessage = ref<string | null>(null)

/** 入力が有効か */
const valid = computed(
  () =>
    form.name.length > 0 &&
    form.type.length > 0 &&
    form.category.length > 0 &&
    form.currencyUnitId !== null &&
    form.key.length > 0,
)

/** 入力内容を保存する */
async function save(): Promise<void> {
  if (!valid.value || form.currencyUnitId === null) {
    return
  }
  saving.value = true
  errorMessage.value = null
  try {
    await financialApi.postRegisterInvestmentProduct({
      ...form,
      currencyUnitId: form.currencyUnitId,
      investmentProductId: props.product?.investmentProductId ?? 0,
    })
    emit('saved')
  } catch (err: unknown) {
    console.error('投資商品の保存に失敗しました', err)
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
      <h3 class="mb-4 text-lg font-semibold">{{ product ? '投資商品の編集' : '投資商品の登録' }}</h3>
      <form class="flex flex-col gap-3" @submit.prevent="save">
        <div class="flex items-center gap-3">
          <label :for="`${id}-name`" class="w-24 text-sm text-muted-foreground">名前</label>
          <input
            :id="`${id}-name`"
            v-model="form.name"
            type="text"
            placeholder="Accenture"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-category`" class="w-24 text-sm text-muted-foreground">カテゴリ</label>
          <input
            :id="`${id}-category`"
            v-model="form.category"
            :list="`${id}-category-candidates`"
            type="text"
            placeholder="米国株式"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <datalist :id="`${id}-category-candidates`">
            <option v-for="c in categoryList" :key="c" :value="c" />
          </datalist>
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-type`" class="w-24 text-sm text-muted-foreground">取得方式</label>
          <input
            :id="`${id}-type`"
            v-model="form.type"
            :list="`${id}-type-candidates`"
            type="text"
            placeholder="ScrapingService.Targets.YahooFinance"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <datalist :id="`${id}-type-candidates`">
            <option v-for="t in typeList" :key="t" :value="t" />
          </datalist>
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-currency`" class="w-24 text-sm text-muted-foreground">通貨単位</label>
          <select
            :id="`${id}-currency`"
            v-model="form.currencyUnitId"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option :value="null" disabled>選択してください</option>
            <option v-for="unit in currencyUnitList" :key="unit.id" :value="unit.id">
              {{ unit.name }}
            </option>
          </select>
        </div>
        <div class="flex items-center gap-3">
          <label :for="`${id}-key`" class="w-24 text-sm text-muted-foreground">キー情報</label>
          <input
            :id="`${id}-key`"
            v-model="form.key"
            type="text"
            placeholder="ACN"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
        <label v-if="product" class="flex items-center gap-2 text-sm">
          <input v-model="form.enable" type="checkbox" class="size-4" />
          株価を取得する
        </label>
        <p v-if="errorMessage" role="alert" class="text-sm text-red-400">{{ errorMessage }}</p>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" @click="emit('close')">キャンセル</Button>
          <Button type="submit" :disabled="!valid || saving">{{ product ? '保存' : '登録' }}</Button>
        </div>
      </form>
    </div>
  </div>
</template>
