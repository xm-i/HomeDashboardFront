<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { useLocalStorage } from '@vueuse/core'
import DateRangeSelector from '@/components/common/DateRangeSelector.vue'
import Panel from '@/components/common/Panel.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import ElectricPowerChart from './components/ElectricPowerChart.vue'
import { useRequest } from '@/composables/useRequest'
import { electricPowerApi } from '@/services/electric-power'
import type { DateRange } from '@/models/date-range.model'
import type { ElectricPower } from '@/models/electric-power.model'

/**
 * 電力（過去）ページ。
 * 任意の日付範囲を指定して電力消費量の折れ線チャートを表示する。
 * Angular 版 `electric-power-past` を移植（cookie 永続化は localStorage に置き換え）。
 */

/** 集計間隔の候補（秒と表示名） */
const periods = [
  { value: 60, label: '1分' },
  { value: 300, label: '5分' },
  { value: 600, label: '10分' },
  { value: 1800, label: '30分' },
  { value: 3600, label: '1時間' },
  { value: 10800, label: '3時間' },
  { value: 21600, label: '6時間' },
  { value: 86400, label: '1日' },
]

/** 1 回に描画する点数の目安 */
const MAX_POINTS = 1500

// 選択値の永続化。終了日が当日の場合は "today" を保存し、次に開いた日の現在時刻まで表示する
const startStr = useLocalStorage<string>('electricPowerPastStartDate', '')
const endStr = useLocalStorage<string>('electricPowerPastEndDate', '')

/** 選択中日付範囲（保存値がなければ直近 7 日間） */
const selectedDateRange = ref<DateRange>({
  startDate: startStr.value ? dayjs(startStr.value) : dayjs().add(-7, 'day').startOf('day'),
  endDate: endStr.value === 'today' || !endStr.value ? dayjs() : dayjs(endStr.value),
})

/** チャートデータ */
const chartData = ref<ElectricPower[]>([])

/** 取得が完了し、期間内にデータがなかったかどうか */
const empty = ref(false)

/** 期間の長さに応じた集計間隔（点数が目安に収まる最小の間隔） */
const period = computed(() => {
  const { startDate, endDate } = selectedDateRange.value
  const seconds = endDate.diff(startDate, 'second')
  return periods.find((x) => seconds / x.value <= MAX_POINTS) ?? periods[periods.length - 1]
})

const { loading, errorMessage, run } = useRequest('電力消費量の取得に失敗しました')

/** 選択中の日付範囲で電力消費量を再取得する */
async function reload(): Promise<void> {
  const { startDate, endDate } = selectedDateRange.value
  await run(
    () =>
      electricPowerApi.getElectricPowerConsumptionList(
        startDate.format('YYYY-MM-DD HH:mm:ss'),
        endDate.format('YYYY-MM-DD HH:mm:ss'),
        period.value.value,
      ),
    (list) => {
      chartData.value = list
      empty.value = list.length === 0
    },
  )
}

// 日付範囲の変更を localStorage に保存しつつデータを再取得する
watch(
  selectedDateRange,
  (range) => {
    startStr.value = range.startDate.format('YYYY-MM-DD HH:mm:ss')
    endStr.value = range.endDate.isSame(dayjs(), 'day')
      ? 'today'
      : range.endDate.format('YYYY-MM-DD HH:mm:ss')
    void reload()
  },
  { deep: true, immediate: true },
)
</script>

<template>
  <div class="space-y-4">
    <DateRangeSelector v-model:date-range="selectedDateRange" :show-time="true" />

    <div class="text-sm text-muted-foreground">{{ period.label }}ごとの平均</div>
    <RequestStatus :loading="loading" :error-message="errorMessage" @retry="reload" />
    <div v-if="empty && !loading && !errorMessage" class="text-sm text-muted-foreground">
      この期間のデータがありません
    </div>

    <Panel>
      <div class="h-[520px]">
        <ElectricPowerChart :data="chartData" />
      </div>
    </Panel>
  </div>
</template>
