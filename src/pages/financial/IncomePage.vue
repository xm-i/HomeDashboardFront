<script setup lang="ts">
import { ref, watch } from 'vue'
import dayjs from 'dayjs'
import { useLocalStorage } from '@vueuse/core'
import DateRangeSelector from '@/components/common/DateRangeSelector.vue'
import Panel from '@/components/common/Panel.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import IncomeTransitionChart from './components/IncomeTransitionChart.vue'
import IncomeRatioChart from './components/IncomeRatioChart.vue'
import IncomeRawDataViewer from './components/IncomeRawDataViewer.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import type { DateRange } from '@/models/date-range.model'
import type { Transaction } from '@/models/transaction.model'
import type { Condition } from '@/models/condition.model'

/**
 * 収入ページ。
 * Angular 版 `IncomeComponent` を移植する。
 * - 日付範囲で取引を取得し、推移チャート・割合チャート・生データテーブルを表示する。
 * - 絞り込み条件は推移/割合チャートから受け取り（emit）、生データテーブルへ渡す。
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

/** 絞り込み条件 */
const filterCondition = ref<Condition<Transaction> | null>(null)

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
    <DateRangeSelector v-model:date-range="selectedDateRange" />
    <RequestStatus :loading="loading" :error-message="errorMessage" @retry="reload" />

    <div class="grid grid-cols-1 gap-3 md:gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel>
        <div class="h-[480px] xl:h-[600px]">
          <IncomeTransitionChart
            :transactions="transactions"
            @filter-condition-change="filterCondition = $event"
          />
        </div>
      </Panel>
      <Panel>
        <div class="h-[480px] xl:h-[600px]">
          <IncomeRatioChart
            :transactions="transactions"
            @filter-condition-change="filterCondition = $event"
          />
        </div>
      </Panel>
    </div>

    <IncomeRawDataViewer :transactions="transactions" :filter-condition="filterCondition" />
  </div>
</template>
