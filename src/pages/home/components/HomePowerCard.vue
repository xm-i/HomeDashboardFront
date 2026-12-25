<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import CurrentPower from '@/pages/electric-power/components/CurrentPower.vue'
import { useCurrentPower } from '@/composables/useCurrentPower'
import { useRequest } from '@/composables/useRequest'
import { electricPowerApi } from '@/services/electric-power'
import { env } from '@/config/env'
import { formatYen } from '@/lib/format'
import { REFRESH_INTERVAL } from '../constants'
import type { DailyElectricEnergy } from '@/models/electric-power.model'

/**
 * 電力カード。現在の消費電力（リアルタイム）と、今日・今月の使用量と電気代を表示する。
 */

const { measuredAt, powerText, pricePerHourText, status } = useCurrentPower()

/** 今月分の 1 日ごとの使用量。未取得時は null */
const dailyEnergies = ref<DailyElectricEnergy[] | null>(null)

const { loading, errorMessage, run } = useRequest('電力使用量の取得に失敗しました')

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

useIntervalFn(() => void reload(), REFRESH_INTERVAL, { immediateCallback: true })
</script>

<template>
  <HomeCard title="電力" to="/electric-power">
    <CurrentPower
      :measured-at="measuredAt"
      :power-text="powerText"
      :price-per-hour-text="pricePerHourText"
      :status="status"
    />
    <dl v-if="summaries.length > 0" class="grid grid-cols-2 gap-3 text-sm">
      <div v-for="item in summaries" :key="item.label">
        <dt class="text-muted-foreground">{{ item.label }}</dt>
        <dd class="tabular-nums">
          <span class="text-lg font-semibold">{{ item.priceText }}</span>
          <span class="ml-1 text-muted-foreground">{{ item.energyText }} kWh</span>
        </dd>
      </div>
    </dl>
    <RequestStatus
      :loading="loading && dailyEnergies === null"
      :error-message="errorMessage"
      @retry="reload"
    />
  </HomeCard>
</template>
