<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import CurrentPower from '@/pages/electric-power/components/CurrentPower.vue'
import HomePowerChart from './HomePowerChart.vue'
import { useCurrentPower } from '@/composables/useCurrentPower'
import { useRequest } from '@/composables/useRequest'
import { electricPowerApi } from '@/services/electric-power'
import { env } from '@/config/env'
import { formatYen } from '@/lib/format'
import { REFRESH_INTERVAL } from '../constants'
import type { DailyElectricEnergy, ElectricPower } from '@/models/electric-power.model'

/**
 * 電力カード。現在の消費電力（リアルタイム）、今日・今月の使用量と電気代、今日の推移を表示する。
 */

const { measuredAt, powerText, pricePerHourText, status } = useCurrentPower()

/** 今日の推移の集計間隔（秒） */
const TODAY_PERIOD = 600

/** 今月分の 1 日ごとの使用量。未取得時は null */
const dailyEnergies = ref<DailyElectricEnergy[] | null>(null)

/** 今日の消費電力の推移（TODAY_PERIOD ごとの平均） */
const todayPowers = ref<ElectricPower[]>([])

const { loading, errorMessage, run } = useRequest('電力使用量の取得に失敗しました')
const todayRequest = useRequest('今日の推移の取得に失敗しました')

/** 今月 1 日から今日までの使用量を取得する */
async function reload(): Promise<void> {
  const today = dayjs()
  await run(
    () =>
      electricPowerApi.getDailyElectricEnergyList(
        today.startOf('month').format('YYYY-MM-DD'),
        today.format('YYYY-MM-DD'),
      ),
    (list) => {
      dailyEnergies.value = list
    },
  )
}

/** 今日の消費電力の推移を取得する */
async function reloadToday(): Promise<void> {
  const now = dayjs()
  await todayRequest.run(
    () =>
      electricPowerApi.getElectricPowerConsumptionList(
        now.startOf('day').format('YYYY-MM-DD HH:mm:ss'),
        now.format('YYYY-MM-DD HH:mm:ss'),
        TODAY_PERIOD,
      ),
    (list) => {
      todayPowers.value = list
    },
  )
}

/** 今日・今月の使用量（kWh）と電気代（円） */
const summaries = computed(() => {
  const list = dailyEnergies.value
  if (!list) {
    return []
  }
  const today = dayjs().format('YYYY-MM-DD')
  const todayEnergy = list.find((x) => x.date === today)?.energy ?? 0
  const monthEnergy = list.reduce((sum, x) => sum + x.energy, 0)
  return [
    { label: '今日', energy: todayEnergy },
    { label: '今月', energy: monthEnergy },
  ].map((x) => ({
    label: x.label,
    energyText: x.energy.toLocaleString(undefined, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    priceText: formatYen(x.energy * env.kwhPrice),
  }))
})

useIntervalFn(
  () => {
    void reload()
    void reloadToday()
  },
  REFRESH_INTERVAL,
  { immediateCallback: true },
)
</script>

<template>
  <HomeCard title="電力" to="/electric-power">
    <div class="mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <CurrentPower
        :measured-at="measuredAt"
        :power-text="powerText"
        :price-per-hour-text="pricePerHourText"
        :status="status"
      />
      <dl v-if="summaries.length > 0" class="flex flex-wrap gap-x-7 gap-y-2">
        <div v-for="item in summaries" :key="item.label">
          <dt class="text-[13px] text-muted-foreground">{{ item.label }}</dt>
          <dd class="whitespace-nowrap">
            <span class="text-xl">{{ item.priceText }}</span>
            <span class="ml-1.5 text-[13px] text-muted-foreground">{{ item.energyText }} kWh</span>
          </dd>
        </div>
      </dl>
    </div>
    <RequestStatus
      class="mt-3"
      :loading="loading && dailyEnergies === null"
      :error-message="errorMessage"
      @retry="reload"
    />
    <div class="mt-4 h-[200px] md:h-[232px]">
      <HomePowerChart :data="todayPowers" />
    </div>
    <RequestStatus
      class="mt-3"
      :error-message="todayRequest.errorMessage.value"
      @retry="reloadToday"
    />
  </HomeCard>
</template>
