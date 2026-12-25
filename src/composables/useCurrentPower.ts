import { computed } from 'vue'
import dayjs from 'dayjs'
import { useNow } from '@vueuse/core'
import { env } from '@/config/env'
import { useSignalR } from '@/composables/useSignalR'
import { useDashboardStore } from '@/stores/dashboard'
import type { ElectricPower } from '@/models/electric-power.model'

/** 最後の受信からこの時間（ミリ秒）を超えたら、値が古いとみなす */
const STALE_THRESHOLD = 3 * 60 * 1000

/** 受信状態の表示内容 */
export interface PowerStatus {
  /** live: 受信中 / waiting: 受信待ち / stale: 値が古い / disconnected: 切断中 */
  type: 'live' | 'waiting' | 'stale' | 'disconnected'
  /** 表示文言 */
  text: string
}

/**
 * 現在の消費電力（SignalR: electric-power-received）を表示用に整形して提供する Composable。
 * @param onReceived 受信するたびに呼ばれるコールバック（チャートへの追記などに使う）
 */
export function useCurrentPower(onReceived?: (power: ElectricPower) => void) {
  const store = useDashboardStore()
  const { onElectricPowerReceived } = useSignalR()

  onElectricPowerReceived((power) => {
    store.latestPower = power
    onReceived?.(power)
  })

  /** 値が古くなったことを検知するための現在時刻 */
  const now = useNow({ interval: 1000 })

  /** 最新の計測時刻 */
  const measuredAt = computed<string>(() =>
    store.latestPower ? dayjs(store.latestPower.timeStamp).format('YYYY-MM-DD HH:mm:ss') : '',
  )

  /** 最新の消費電力（W）。未受信時は「-」 */
  const powerText = computed<string>(() => store.latestPower?.electricPower.toLocaleString() ?? '-')

  /** 1 時間あたりの電気料金（円）。kwhPrice * W / 1000。未受信時は「-」 */
  const pricePerHourText = computed<string>(() =>
    store.latestPower
      ? ((env.kwhPrice * store.latestPower.electricPower) / 1000).toLocaleString(undefined, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : '-',
  )

  /** 受信状態（切断や計測の停止に気付けるように表示する） */
  const status = computed<PowerStatus>(() => {
    if (store.connectionLost) {
      return { type: 'disconnected', text: '接続が切れています。再接続しています…' }
    }
    if (!store.latestPower) {
      return { type: 'waiting', text: '受信を待っています…' }
    }
    if (now.value.getTime() - dayjs(store.latestPower.timeStamp).valueOf() > STALE_THRESHOLD) {
      return { type: 'stale', text: '3分以上、新しい値を受信していません' }
    }
    return { type: 'live', text: '受信中' }
  })

  return { measuredAt, powerText, pricePerHourText, status }
}
