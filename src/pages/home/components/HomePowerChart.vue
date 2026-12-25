<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import Highcharts from 'highcharts'
import ChartBase from '@/components/common/ChartBase.vue'
import { chartTheme } from '@/lib/highcharts'
import type { ElectricPower } from '@/models/electric-power.model'

/**
 * TOP ページの今日の消費電力チャート。
 * 1 日の流れが分かるように、横軸はいつも 0 時から 24 時までにする。
 */
const props = defineProps<{
  /** 今日の消費電力の推移 */
  data: ElectricPower[]
}>()

/** 1 時間（ミリ秒） */
const HOUR = 60 * 60 * 1000

/** チャートオプション */
const chartOptions = computed<Highcharts.Options>(() => {
  // 日付が変わったあとの再取得で、横軸も新しい日に移る
  const latest = props.data[props.data.length - 1]
  const dayStart = dayjs(latest?.timeStamp).startOf('day').valueOf()
  return {
    chart: { type: 'area' },
    title: { text: undefined },
    legend: { enabled: false },
    xAxis: {
      type: 'datetime',
      min: dayStart,
      max: dayStart + 24 * HOUR,
      tickInterval: 6 * HOUR,
      labels: {
        formatter() {
          return `${(Number(this.value) - dayStart) / HOUR}時`
        },
      },
    },
    yAxis: { min: 0, title: { text: undefined }, tickAmount: 4 },
    tooltip: {
      formatter() {
        return `${dayjs(Number(this.x)).format('HH:mm')}<br>${Highcharts.numberFormat(this.y ?? 0, 0, '', ',')} W`
      },
    },
    series: [
      {
        type: 'area',
        name: '消費電力',
        color: chartTheme.line,
        fillOpacity: 0.12,
        lineWidth: 2,
        stacking: undefined,
        data: props.data.map((x) => [dayjs(x.timeStamp).valueOf(), x.electricPower]),
      },
    ],
  }
})
</script>

<template>
  <ChartBase :options="chartOptions" />
</template>
