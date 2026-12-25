<script setup lang="ts">
import { ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import { formatYen } from '@/lib/format'
import { REFRESH_INTERVAL } from '../constants'

/**
 * 資産の合計カード。最新日の合計と、先月末からの増減を表示する。
 */

/** 集計結果。未取得時、または対象期間にデータがないときは null */
const summary = ref<{
  /** 最新のデータの日付 */
  date: string
  total: number
  /** 先月末からの増減。先月末のデータがなければ null */
  difference: number | null
} | null>(null)

/** 対象期間にデータがなかったかどうか */
const empty = ref(false)

const { loading, errorMessage, run } = useRequest('資産の取得に失敗しました')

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
      const latestDate = [...totals.keys()].sort().pop()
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
      }
    },
  )
}

useIntervalFn(() => void reload(), REFRESH_INTERVAL, { immediateCallback: true })
</script>

<template>
  <HomeCard title="資産の合計" to="/financial/asset">
    <div v-if="summary" class="space-y-1">
      <div class="text-3xl font-bold tabular-nums">{{ formatYen(summary.total) }}</div>
      <div class="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
        <span v-if="summary.difference !== null">
          先月末から
          <span
            class="tabular-nums"
            :class="{
              'text-emerald-400': summary.difference > 0,
              'text-rose-400': summary.difference < 0,
            }"
            >{{ summary.difference > 0 ? '+' : '' }}{{ formatYen(summary.difference) }}</span
          >
        </span>
        <span>{{ dayjs(summary.date).format('M/D') }} 時点</span>
      </div>
    </div>
    <div v-else-if="empty" class="text-sm text-muted-foreground">今月のデータがありません</div>
    <RequestStatus
      :loading="loading && summary === null"
      :error-message="errorMessage"
      @retry="reload"
    />
  </HomeCard>
</template>
