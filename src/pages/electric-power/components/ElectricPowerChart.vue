<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import Highcharts from 'highcharts'
import ChartBase from '@/components/common/ChartBase.vue'
import { chartTheme } from '@/lib/highcharts'
import type { ElectricPower } from '@/models/electric-power.model'

/**
 * 電力消費量のチャート（線の下を薄く塗った折れ線）。
 * Angular 版 `electric-power-chart` を ChartBase で再現する。
 * - `data` プロパティ（ElectricPower[]）を渡すと系列を再構築する。
 * - Top ページ: 公開した `addPoint` を呼んでリアルタイムに点を追加する。
 */
const props = defineProps<{
  /** 描画対象の電力消費量リスト */
  data?: ElectricPower[]
}>()

/** リアルタイム追記で保持する最大の点数（開いたままでも増え続けないように古い点から捨てる） */
const MAX_LIVE_POINTS = 3000

/** ChartBase インスタンス参照（リアルタイム addPoint 用にチャート本体へアクセスする） */
const chartBaseRef = ref<InstanceType<typeof ChartBase> | null>(null)

/** ツールチップ整形（Angular 版の formatter を踏襲: 日時 + 値 W） */
const tooltipFormatter: Highcharts.TooltipFormatterCallbackFunction = function () {
  const dateStr = this.series.chart.time.dateFormat('%Y/%m/%d %H:%M:%S', Number(this.x))
  return `<span style="font-size:10px">${dateStr}</span><br><span style="fill:${this.color}">●</span><span>${this.series.name} :</span> <span style="font-weight:bold">${this.y}</span> W`
}

/** チャートオプション（`data` の変化で系列データを再構築する） */
const chartOptions = computed<Highcharts.Options>(() => ({
  chart: { type: 'area' },
  title: { text: '電力消費量' },
  xAxis: {
    type: 'datetime',
    dateTimeLabelFormats: { year: '%Y', month: '%Y/%m', week: '%m/%d', day: '%m/%d' },
  },
  tooltip: { formatter: tooltipFormatter },
  // 配列で渡すと既定の見た目とマージされないので、オブジェクトで渡す
  yAxis: {
    labels: { format: '{value} W' },
    title: { text: undefined },
    min: 0,
  },
  series: [
    {
      type: 'area',
      name: '消費電力',
      color: chartTheme.line,
      fillOpacity: 0.12,
      lineWidth: 2,
      stacking: undefined,
      showInLegend: false,
      data: (props.data ?? []).map((x) => [dayjs(x.timeStamp).valueOf(), x.electricPower]),
    },
  ],
}))

/**
 * リアルタイムに 1 点追加する（Top ページの SignalR 受信時に呼ぶ）。
 * @param power 受信した電力使用量
 */
function addPoint(power: ElectricPower): void {
  const series = chartBaseRef.value?.chart?.series[0]
  series?.addPoint(
    [dayjs(power.timeStamp).valueOf(), power.electricPower],
    true,
    series.points.length >= MAX_LIVE_POINTS,
  )
}

defineExpose({ addPoint })
</script>

<template>
  <ChartBase ref="chartBaseRef" :options="chartOptions" />
</template>
