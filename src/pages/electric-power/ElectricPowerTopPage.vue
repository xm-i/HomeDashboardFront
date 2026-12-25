<script setup lang="ts">
import { onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import Panel from '@/components/common/Panel.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import CurrentPower from './components/CurrentPower.vue'
import ElectricPowerChart from './components/ElectricPowerChart.vue'
import { useCurrentPower } from '@/composables/useCurrentPower'
import { useRequest } from '@/composables/useRequest'
import { electricPowerApi } from '@/services/electric-power'
import type { ElectricPower } from '@/models/electric-power.model'

/**
 * 電力（Top）ページ。
 * SignalR（electric-power-received）で受信した最新値を表示し、
 * 直近の推移を描いたチャートへリアルタイムに点を追加する。
 * Angular 版 `electric-power-top` を移植。
 */

/** 開いたときに読み込む直近の時間 */
const INITIAL_HOURS = 3
/** 直近の推移の集計間隔（秒） */
const INITIAL_PERIOD = 60

/** チャートコンポーネント参照（addPoint 呼び出し用） */
const chartRef = ref<InstanceType<typeof ElectricPowerChart> | null>(null)

/** 直近の推移 */
const recentData = ref<ElectricPower[]>([])

const { measuredAt, powerText, pricePerHourText, status } = useCurrentPower((power) => {
  chartRef.value?.addPoint(power)
})

const { loading, errorMessage, run } = useRequest('直近の推移の取得に失敗しました')

/** 直近の推移を取得する */
async function reload(): Promise<void> {
  const now = dayjs()
  await run(
    () =>
      electricPowerApi.getElectricPowerConsumptionList(
        now.add(-INITIAL_HOURS, 'hour').format('YYYY-MM-DD HH:mm:ss'),
        now.format('YYYY-MM-DD HH:mm:ss'),
        INITIAL_PERIOD,
      ),
    (list) => {
      recentData.value = list
    },
  )
}

onMounted(reload)
</script>

<template>
  <Panel class="space-y-6">
    <CurrentPower
      :measured-at="measuredAt"
      :power-text="powerText"
      :price-per-hour-text="pricePerHourText"
      :status="status"
    />
    <RequestStatus :loading="loading" :error-message="errorMessage" @retry="reload" />
    <div class="h-[520px]">
      <ElectricPowerChart ref="chartRef" :data="recentData" />
    </div>
  </Panel>
</template>
