<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { useLocalStorage } from '@vueuse/core'
import { X } from 'lucide-vue-next'
import DateRangeSelector from '@/components/common/DateRangeSelector.vue'
import Panel from '@/components/common/Panel.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import ExpenseTransitionChart from './components/ExpenseTransitionChart.vue'
import ExpenseRatioChart from './components/ExpenseRatioChart.vue'
import ExpenseRawDataViewer from './components/ExpenseRawDataViewer.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import { TransactionCondition } from '@/models/condition.model'
import type { DateRange } from '@/models/date-range.model'
import type { Transaction } from '@/models/transaction.model'

/**
 * 支出ページ。
 * Angular 版 `ExpenseComponent` を移植する。
 * - 日付範囲で取引を取得し、推移チャート・割合チャート・生データテーブルを表示する。
 * - フィルター条件は推移/割合チャートと双方向（v-model）で共有し、画面上部のボタンで外せる。
 */

// 永続化（Angular 版 cookie startDate / endDate）
const startStr = useLocalStorage<string>('startDate', '')
const endStr = useLocalStorage<string>('endDate', '')

const initialStart = startStr.value
  ? dayjs(startStr.value)
  : dayjs().add(-6, 'month').startOf('month')
const initialEnd = endStr.value === 'today' || !endStr.value ? dayjs() : dayjs(endStr.value)

/** 選択中日付範囲 */
const selectedDateRange = ref<DateRange>({ startDate: initialStart, endDate: initialEnd })

/** 取引履歴生データ */
const transactions = ref<Transaction[]>([])

/** フィルター条件 */
const filterCondition = ref<TransactionCondition>(new TransactionCondition())

/** 絞り込み条件の一部を変えた新しい条件にする */
function updateFilter(changes: Partial<TransactionCondition>): void {
  filterCondition.value = Object.assign(new TransactionCondition(), filterCondition.value, changes)
}

/** 効いている絞り込み条件（年月・カテゴリ）と、それを外す操作 */
const filterChips = computed<{ label: string; clear: () => void }[]>(() => {
  const { month, largeCategory, middleCategory } = filterCondition.value
  const chips = []
  if (month !== null) {
    chips.push({
      label: dayjs(`${month}-01`).format('YYYY年M月'),
      clear: () => updateFilter({ month: null }),
    })
  }
  if (largeCategory !== null || middleCategory !== null) {
    chips.push({
      label: [largeCategory, middleCategory].filter((x) => x !== null).join(' / '),
      clear: () => updateFilter({ largeCategory: null, middleCategory: null }),
    })
  }
  return chips
})

const { loading, errorMessage, run } = useRequest('取引の取得に失敗しました')

/** 選択範囲の取引を取得し、選択値を保存する */
async function reload(): Promise<void> {
  await run(
    () =>
      financialApi.getTransactions(
        selectedDateRange.value.startDate.format('YYYY-MM-DD'),
        selectedDateRange.value.endDate.format('YYYY-MM-DD'),
      ),
    (list) => {
      transactions.value = list ?? []
    },
  )
  startStr.value = selectedDateRange.value.startDate.format('YYYY-MM-DD')
  endStr.value =
    selectedDateRange.value.endDate.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD')
      ? 'today'
      : selectedDateRange.value.endDate.format('YYYY-MM-DD')
}

watch(selectedDateRange, () => void reload(), { deep: true, immediate: true })
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <DateRangeSelector v-model:date-range="selectedDateRange" />

      <!-- 絞り込み条件。押すと、その条件を外す -->
      <button
        v-for="chip in filterChips"
        :key="chip.label"
        type="button"
        :aria-label="`${chip.label}の絞り込みを外す`"
        class="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm transition-colors hover:bg-accent"
        @click="chip.clear"
      >
        {{ chip.label }}
        <X class="size-3.5 text-muted-foreground" />
      </button>
      <span v-if="filterChips.length === 0" class="text-[13px] text-muted-foreground">
        グラフを押すと絞り込めます
      </span>
    </div>
    <RequestStatus :loading="loading" :error-message="errorMessage" @retry="reload" />

    <div class="grid grid-cols-1 gap-3 md:gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel>
        <div class="h-[480px] xl:h-[600px]">
          <ExpenseTransitionChart
            :transactions="transactions"
            v-model:filter-condition="filterCondition"
          />
        </div>
      </Panel>
      <Panel>
        <div class="h-[480px] xl:h-[600px]">
          <ExpenseRatioChart :transactions="transactions" v-model:filter-condition="filterCondition" />
        </div>
      </Panel>
    </div>

    <ExpenseRawDataViewer :transactions="transactions" :filter-condition="filterCondition" />
  </div>
</template>
