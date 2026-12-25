<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import HomeAssetChart from './HomeAssetChart.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import { ASSET_STALE_DAYS, RATE_STALE_DAYS, isStale } from '@/lib/data-freshness'
import { formatYen } from '@/lib/format'
import { REFRESH_INTERVAL } from '../constants'
import type { LatestDataDates } from '@/models/latest-data-dates.model'

/**
 * 資産の合計カード。最新日の合計と、先月末からの増減・推移を表示する。
 * 家計簿や株価の取得が止まっているときは、いつから更新されていないかも表示する。
 */

/** 集計結果。未取得時、または対象期間にデータがないときは null */
const summary = ref<{
  /** 最新のデータの日付 */
  date: string
  total: number
  /** 先月末からの増減。先月末のデータがなければ null */
  difference: number | null
  /** 日ごとの合計（日付の昇順） */
  history: { date: string; total: number }[]
} | null>(null)

/** 対象期間にデータがなかったかどうか */
const empty = ref(false)

/** 元データの最終日。未取得時は null */
const dataDates = ref<LatestDataDates | null>(null)

const { loading, errorMessage, run } = useRequest('資産の取得に失敗しました')
const dataDatesRequest = useRequest('データの更新日の取得に失敗しました')

/** 更新が止まっているデータのお知らせ */
const staleMessages = computed<string[]>(() => {
  if (dataDates.value === null) {
    return []
  }
  const { assetDate, investmentRateDate, currencyRateDate } = dataDates.value
  return [
    { name: '家計簿', date: assetDate, days: ASSET_STALE_DAYS },
    { name: '一部の株価', date: investmentRateDate, days: RATE_STALE_DAYS },
    { name: '為替レート', date: currencyRateDate, days: RATE_STALE_DAYS },
  ]
    .filter((x) => isStale(x.date, x.days))
    .map((x) => `${x.name}が ${dayjs(x.date).format('M/D')} から更新されていません`)
})

/** 元データの最終日を取得する */
async function reloadDataDates(): Promise<void> {
  await dataDatesRequest.run(financialApi.getLatestDataDates, (result) => {
    dataDates.value = result
  })
}

/** 先月末から今日までの資産を取得して集計する */
async function reload(): Promise<void> {
  const today = dayjs()
  const lastMonthEnd = today.add(-1, 'month').endOf('month').format('YYYY-MM-DD')

  await run(
    () => financialApi.getAssets(lastMonthEnd, today.format('YYYY-MM-DD')),
    (assets) => {
      const totals = new Map<string, number>()
      for (const asset of assets) {
        totals.set(asset.date, (totals.get(asset.date) ?? 0) + asset.amount)
      }
      const history = [...totals.entries()]
        .map(([date, total]) => ({ date, total }))
        .sort((a, b) => a.date.localeCompare(b.date))
      const latestDate = history[history.length - 1]?.date
      empty.value = latestDate === undefined
      if (latestDate === undefined) {
        summary.value = null
        return
      }
      const total = totals.get(latestDate) ?? 0
      const lastMonthTotal = totals.get(lastMonthEnd)
      summary.value = {
        date: latestDate,
        total,
        difference:
          lastMonthTotal === undefined || latestDate === lastMonthEnd
            ? null
            : total - lastMonthTotal,
        history,
      }
    },
  )
}

useIntervalFn(
  () => {
    void reload()
    void reloadDataDates()
  },
  REFRESH_INTERVAL,
  { immediateCallback: true },
)
</script>

<template>
  <HomeCard title="資産の合計" to="/financial/asset" class="flex flex-col">
    <template v-if="summary">
      <div class="mt-2 text-4xl font-light leading-tight md:text-3xl xl:text-4xl">
        {{ formatYen(summary.total) }}
      </div>
      <div v-if="summary.difference !== null" class="mt-1 text-[13px] text-muted-foreground">
        先月末から
        <span
          :class="{
            'text-positive': summary.difference > 0,
            'text-negative': summary.difference < 0,
          }"
          >{{ summary.difference > 0 ? '+' : '' }}{{ formatYen(summary.difference) }}</span
        >
      </div>
      <!-- 隣のカードに高さが合うように、余った分までグラフを広げる -->
      <div v-if="summary.history.length > 1" class="relative mt-4 min-h-[150px] flex-1">
        <div class="absolute inset-0">
          <HomeAssetChart :totals="summary.history" />
        </div>
      </div>
      <div class="mt-3 text-[13px] text-muted-foreground">
        {{ dayjs(summary.date).format('M/D') }} 時点<template v-if="dataDates?.investmentRateDate"
          >（株価は {{ dayjs(dataDates.investmentRateDate).format('M/D') }}）</template
        >
      </div>
    </template>
    <div v-else-if="empty" class="mt-3 text-sm text-muted-foreground">今月のデータがありません</div>
    <RequestStatus
      class="mt-3"
      :loading="loading && summary === null"
      :error-message="errorMessage"
      @retry="reload"
    />
    <ul v-if="staleMessages.length > 0" class="mt-3 space-y-1 text-[13px] text-warning">
      <li v-for="text in staleMessages" :key="text">{{ text }}</li>
    </ul>
    <RequestStatus
      class="mt-3"
      :error-message="dataDatesRequest.errorMessage.value"
      @retry="reloadDataDates"
    />
  </HomeCard>
</template>
