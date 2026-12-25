<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useIntervalFn } from '@vueuse/core'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { useRequest } from '@/composables/useRequest'
import { financialApi } from '@/services/financial'
import { formatYen } from '@/lib/format'
import { neutralChartColor } from '@/lib/highcharts'
import { getLargeCategoryColor } from '@/pages/financial/utils/util'
import { REFRESH_INTERVAL } from '../constants'
import type { Transaction } from '@/models/transaction.model'

/**
 * 今月の支出カード。合計・先月の同じ日までとの差・カテゴリごとの内訳を表示する。
 * 支出は家計簿の支出ページと同じく、金額がマイナスの取引を正の値へ反転して集計する。
 */

/** 内訳に名前を出すカテゴリの数。残りは 1 つにまとめる */
const CATEGORY_COUNT = 6

/** 集計結果。未取得時は null */
const summary = ref<{
  total: number
  /** 先月の同じ日までの合計との差 */
  difference: number
  categories: { name: string; amount: number; color: string }[]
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
      const categories = [...amounts.entries()]
        .map(([name, amount]) => ({ name, amount, color: getLargeCategoryColor(name) }))
        .sort((a, b) => b.amount - a.amount)
      const rest = categories.splice(CATEGORY_COUNT)
      if (rest.length > 0) {
        categories.push({
          name: 'それ以外',
          amount: rest.reduce((sum, x) => sum + x.amount, 0),
          color: neutralChartColor,
        })
      }
      summary.value = { total, difference: total - sumExpense(lastMonth), categories }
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
      <div class="mt-2 text-4xl font-light leading-tight">{{ formatYen(summary.total) }}</div>
      <div class="mt-1 text-[13px] text-muted-foreground">{{ differenceText }}</div>
      <template v-if="summary.categories.length > 0">
        <!-- 内訳の割合。名前と金額は下の一覧にあるため、読み上げの対象から外す -->
        <div aria-hidden="true" class="mt-5 flex h-2.5 gap-[3px]">
          <span
            v-for="category in summary.categories"
            :key="category.name"
            class="min-w-[3px] rounded-[3px]"
            :style="{ flex: `${category.amount} 1 0%`, backgroundColor: category.color }"
          />
        </div>
        <dl class="mt-4 grid grid-cols-1 gap-x-7 gap-y-1.5 text-sm md:grid-cols-2">
          <div
            v-for="category in summary.categories"
            :key="category.name"
            class="flex items-center gap-2"
          >
            <dt class="flex min-w-0 items-center gap-2 text-foreground/80">
              <span
                aria-hidden="true"
                class="size-2.5 shrink-0 rounded-[3px]"
                :style="{ backgroundColor: category.color }"
              />
              <span class="truncate">{{ category.name }}</span>
            </dt>
            <dd class="ml-auto shrink-0 tabular-nums">{{ formatYen(category.amount) }}</dd>
          </div>
        </dl>
      </template>
    </template>
    <RequestStatus
      class="mt-3"
      :loading="loading && summary === null"
      :error-message="errorMessage"
      @retry="reload"
    />
  </HomeCard>
</template>
