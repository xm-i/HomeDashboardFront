import Highcharts from 'highcharts'
import HighchartsSunburst from 'highcharts/modules/sunburst'

// sunburst（支出割合・投資ポートフォリオの円階層チャート）を有効化する
HighchartsSunburst(Highcharts)

/**
 * グラフの地・文字・線の色。
 * Highcharts は CSS 変数を計算に使えないため、src/assets/index.css の `.dark` と同じ色をここにも持つ。
 */
export const chartTheme = {
  /** グラフを載せるカードの色（--card） */
  surface: '#1E2023',
  /** 主な文字（--foreground） */
  ink: '#F0F0EE',
  /** 目盛りなどの控えめな文字（--muted-foreground） */
  muted: '#A3A6A8',
  /** 目盛り線（--border） */
  grid: '#2D3034',
  /** 基準線 */
  axis: '#45494E',
  /** ツールチップの地（--accent） */
  tooltip: '#2D3034',
  /** 系列が 1 つだけのグラフの線（--primary） */
  line: '#7FB8E8',
} as const

/**
 * 系列の色。前半が濃い色、後半が同じ系統の明るい色。
 * カード（chartTheme.surface）の上で見分けられるように選んであり、隣り合う色は色覚の違いも考慮している。
 */
export const highChartsColors: string[] = [
  '#4C93DE',
  '#D97A45',
  '#2FA08C',
  '#C2942B',
  '#CF5F8C',
  '#8B7FDB',
  '#6FA040',
  '#C94F4F',
  '#A6D3FA',
  '#FFB98F',
  '#7FE3CC',
  '#F2DE86',
  '#F9A9CF',
  '#CDB4FF',
  '#B4DE8E',
]

/** 分類できないものに使う灰色 */
export const neutralChartColor = '#6B7076'

/** インデックスに対応する系列カラーを取得する */
export function getHighChartsColor(num: number): string {
  const id = num % highChartsColors.length
  return highChartsColors[id]
}

/**
 * 凡例の 1 項目分の表示。名前の後ろに金額を控えめに添える。
 * 金額が無いか 0 のときは「-」にする。スマホ幅などで 1 行に入らないときは、金額を次の行に送る。
 */
export function legendLabel(
  item: Highcharts.Point | Highcharts.Series,
  amount: number | null | undefined,
): string {
  const text = amount ? `${Highcharts.numberFormat(amount, 0, '', ',')}円` : '-'
  const chart = 'series' in item ? item.series.chart : item.chart
  // 名前は全角 13px、金額は半角 7px として見積もる。60px は記号と余白の分
  const fits = item.name.length * 13 + text.length * 7 + 60 <= chart.chartWidth
  return `${item.name}${fits ? '\u2002' : '<br/>'}<span style="color:${chartTheme.muted};font-size:12px">${text}</span>`
}

/** 軸の共通の見た目 */
const axisDefaults = {
  gridLineColor: chartTheme.grid,
  lineColor: chartTheme.axis,
  tickColor: chartTheme.axis,
  labels: { style: { color: chartTheme.muted, fontSize: '12px' } },
  title: { style: { color: chartTheme.muted, fontSize: '12px' } },
}

/**
 * 全チャート共通の既定オプション（ダークテーマ）。
 * 各チャートはこのオプションをベースにマージして利用する。
 * 背景は透明で、グラフを載せるカードの色がそのまま見える。
 */
export const defaultHighchartsOptions: Highcharts.Options = {
  chart: {
    backgroundColor: 'transparent',
    spacing: [4, 0, 4, 0],
    animation: {
      duration: 200,
    },
    style: {
      fontFamily: 'inherit',
    },
  },
  colors: highChartsColors,
  time: {
    useUTC: false,
  },
  title: {
    align: 'left',
    margin: 20,
    style: {
      color: chartTheme.ink,
      fontSize: '16px',
      fontWeight: '500',
    },
  },
  subtitle: {
    align: 'left',
    style: {
      color: chartTheme.muted,
      fontSize: '13px',
    },
  },
  tooltip: {
    backgroundColor: chartTheme.tooltip,
    borderWidth: 0,
    borderRadius: 10,
    padding: 10,
    shadow: false,
    style: {
      color: chartTheme.ink,
      fontSize: '13px',
    },
    dateTimeLabelFormats: {
      year: '%Y',
      month: '%Y/%m',
      week: '%Y/%m/%d',
      day: '%Y/%m/%d',
      hour: '%Y/%m/%d %H',
      minute: '%Y/%m/%d %H:%M',
      second: '%Y/%m/%d %H:%M:%S',
    },
  },
  xAxis: {
    ...axisDefaults,
    tickLength: 4,
  },
  yAxis: {
    ...axisDefaults,
    stackLabels: {
      style: {
        color: chartTheme.muted,
        fontSize: '12px',
        fontWeight: '400',
        textOutline: 'none',
      },
    },
  },
  plotOptions: {
    series: {
      dataLabels: {
        color: chartTheme.ink,
        style: {
          fontSize: '13px',
          fontWeight: '400',
          textOutline: 'none',
        },
      },
      marker: {
        enabled: false,
      },
    },
    line: {
      lineWidth: 2,
    },
    area: {
      stacking: 'normal',
      lineWidth: 1,
      fillOpacity: 0.9,
    },
    column: {
      // カードと同じ色の縁で、積み上げの境目にすき間を見せる
      borderColor: chartTheme.surface,
      borderWidth: 1,
      borderRadius: 4,
      maxPointWidth: 36,
    },
    pie: {
      borderColor: chartTheme.surface,
      borderWidth: 2,
    },
    sunburst: {
      borderColor: chartTheme.surface,
      borderWidth: 2,
      // 塗りの明るさに応じて白か黒を選ぶ
      dataLabels: { color: 'contrast' },
    },
  },
  legend: {
    // 項目を詰めて並べ、凡例の行数を減らしてグラフを広く取る
    alignColumns: false,
    itemDistance: 16,
    // 項目が多いときは凡例の中でページを分け、グラフがつぶれないようにする
    // 高さは 8 行分（1 行 20px と、上下の余白・ページ送りの 28px）
    maxHeight: 188,
    itemStyle: {
      color: chartTheme.ink,
      fontSize: '13px',
      fontWeight: '400',
    },
    itemHoverStyle: {
      color: chartTheme.line,
    },
    itemHiddenStyle: {
      color: chartTheme.axis,
    },
    navigation: {
      activeColor: chartTheme.line,
      inactiveColor: chartTheme.axis,
      style: { color: chartTheme.muted },
    },
    title: {
      style: {
        color: chartTheme.muted,
      },
    },
  },
  credits: {
    enabled: false,
  },
}
