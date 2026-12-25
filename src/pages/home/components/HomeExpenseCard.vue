<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import { formatYen } from '@/lib/format'
import { REFRESH_INTERVAL } from '../constants'
import type { Transaction } from '@/models/transaction.model'

/**
 * 今月の支出カード。合計・先月の同じ日までとの差・金額の大きいカテゴリを表示する。
 * 支出は家計簿の支出ページと同じく、金額がマイナスの取引を正の値へ反転して集計する。
 */

/** 表示するカテゴリの数 */
const CATEGORY_COUNT = 3

/** 集計結果。未取得時は null */
const summary = ref<{
  total: number
  /** 先月の同じ日までの合計との差 */
  difference: number
  categories: { name: string; amount: number }[]
} | null>(null)

const { loading, errorMessage, run } = useRequest('支出の取得に失敗しました')

/** 支出の合計を求める */
function sumExpense(transactions: Transaction[]): number {
  return transactions.reduce((sum, x) => sum + (x.amount < 0 ? -x.amount : 0), 0)
}

/** 先月 1 日から今日までの取引を取得して集計する */
async function reload(): Promise<void> {
  const today = dayjs()
  const monthStart = today.startOf('month').format('YYYY-MM-DD')
  const lastMonthStart = today.add(-1, 'month').startOf('month').format('YYYY-MM-DD')
  // 先月に同じ日がない場合（31 日など）は、dayjs が先月の末日に丸める
  const lastMonthSameDay = today.add(-1, 'month').format('YYYY-MM-DD')

  await run(
    () => financialApi.getTransactions(lastMonthStart, today.format('YYYY-MM-DD')),
    (transactions) => {
      const thisMonth = transactions.filter((x) => x.date >= monthStart)
      const lastMonth = transactions.filter((x) => x.date <= lastMonthSameDay)
      const amounts = new Map<string, number>()
      for (const x of thisMonth) {
        if (x.amount < 0) {
          amounts.set(x.largeCategory, (amounts.get(x.largeCategory) ?? 0) - x.amount)
        }
      }
      const total = sumExpense(thisMonth)
      summary.value = {
        total,
        difference: total - sumExpense(lastMonth),
        categories: [...amounts.entries()]
          .map(([name, amount]) => ({ name, amount }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, CATEGORY_COUNT),
      }
    },
  )
}

/** 先月との差の表示文言 */
const differenceText = computed<string>(() => {
  const difference = summary.value?.difference ?? 0
  if (difference === 0) {
    return '先月の同じ日までと同額'
  }
  return `先月の同じ日までより ${formatYen(Math.abs(difference))} ${difference > 0 ? '多い' : '少ない'}`
})

useIntervalFn(() => void reload(), REFRESH_INTERVAL, { immediateCallback: true })
</script>

<template>
  <HomeCard title="今月の支出" to="/financial/expense">
    <template v-if="summary">
      <div class="space-y-1">
        <div class="text-3xl font-bold tabular-nums">{{ formatYen(summary.total) }}</div>
        <div class="text-xs text-muted-foreground">{{ differenceText }}</div>
      </div>
      <dl class="space-y-1 text-sm">
        <div
          v-for="category in summary.categories"
          :key="category.name"
          class="flex justify-between gap-3"
        >
          <dt class="truncate text-muted-foreground">{{ category.name }}</dt>
          <dd class="shrink-0 tabular-nums">{{ formatYen(category.amount) }}</dd>
        </div>
      </dl>
    </template>
    <RequestStatus
      :loading="loading && summary === null"
      :error-message="errorMessage"
      @retry="reload"
    />
  </HomeCard>
</template>
