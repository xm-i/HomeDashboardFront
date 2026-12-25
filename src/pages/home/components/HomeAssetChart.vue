<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import type Highcharts from 'highcharts'
import ChartBase from '@/components/common/ChartBase.vue'
import { chartTheme } from '@/lib/highcharts'
import { formatYen } from '@/lib/format'

/**
 * TOP ページの資産の合計の推移。軸を省いた線だけのチャートで、増減の流れを見せる。
 */
const props = defineProps<{
  /** 日付（YYYY-MM-DD）と合計の一覧。日付の昇順 */
  totals: { date: string; total: number }[]
}>()

/** チャートオプション */
const chartOptions = computed<Highcharts.Options>(() => {
  const lastIndex = props.totals.length - 1
  return {
    chart: { type: 'line', spacing: [8, 8, 8, 8] },
    title: { text: undefined },
    legend: { enabled: false },
    xAxis: { type: 'datetime', visible: false },
    yAxis: { visible: false, startOnTick: false, endOnTick: false },
    tooltip: {
      formatter() {
        return `${dayjs(Number(this.x)).format('M/D')}<br>${formatYen(this.y ?? 0)}`
      },
    },
    series: [
      {
        type: 'line',
        name: '資産の合計',
        color: chartTheme.line,
        data: props.totals.map((x, index) => ({
          x: dayjs(x.date).valueOf(),
          y: x.total,
          // 最新の日だけ点を打つ
          marker: {
            enabled: index === lastIndex,
            radius: 5,
            lineColor: chartTheme.surface,
            lineWidth: 2,
          },
        })),
      },
    ],
  }
})
</script>

<template>
  <ChartBase :options="chartOptions" />
</template>
