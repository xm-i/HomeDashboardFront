import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr'
import { env } from '@/config/env'
import { resolveBaseUrl } from '@/lib/http'
import type { ElectricPower } from '@/models/electric-power.model'

/** 最初の接続に失敗したときに再試行するまでの間隔（ミリ秒） */
const RETRY_INTERVAL = 3000

/**
 * ダッシュボード全体のグローバル状態を管理するストア。
 * SignalR（dashboard-hub）への**単一接続**をここで集中管理する。
 * 各画面は `useSignalR` Composable 経由でイベントを購読する。
 */
export const useDashboardStore = defineStore('dashboard', () => {
  /** アプリ名（プレースホルダ） */
  const appName = ref('HomeDashboard')

  /** SignalR の Hub 接続（単一インスタンス）。リアクティブ追跡は不要なため shallowRef を使用 */
  const connection = shallowRef<HubConnection | null>(null)

  /** 現在の接続状態 */
  const connectionState = ref<HubConnectionState>(HubConnectionState.Disconnected)

  /** 接続に失敗した、または切断されて、まだ復旧していない状態かどうか（再試行中も true のまま） */
  const connectionLost = ref(false)

  /** 最後に受信した消費電力（画面を移動しても直前の値を表示するために保持する） */
  const latestPower = shallowRef<ElectricPower | null>(null)

  /** 再試行用のタイマー ID */
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  /** Hub 接続の URL を組み立てる（プロトコル相対URLや相対パスを解決する） */
  function buildHubUrl(): string {
    const baseUrl = resolveBaseUrl(env.apiUrl || '/')
    return new URL('api/hubs/dashboard-hub', baseUrl).toString()
  }

  /**
   * Hub 接続を生成する（未生成の場合のみ）。
   * Angular 版の自動再接続設定（1 秒間隔）を踏襲する。
   */
  function ensureConnection(): HubConnection {
    if (connection.value) {
      return connection.value
    }

    const conn = new HubConnectionBuilder()
      .withUrl(buildHubUrl())
      .withAutomaticReconnect({
        // 失敗回数によらず常に 1 秒後に再試行する（Angular 版と同等）
        nextRetryDelayInMilliseconds: () => 1000,
      })
      .build()

    conn.onreconnecting(() => {
      connectionState.value = HubConnectionState.Reconnecting
      connectionLost.value = true
    })
    conn.onreconnected(() => {
      connectionState.value = HubConnectionState.Connected
      connectionLost.value = false
    })
    conn.onclose(() => {
      connectionState.value = HubConnectionState.Disconnected
      // stopConnection による切断では connection が破棄済みなので再接続しない
      if (connection.value === conn) {
        connectionLost.value = true
        scheduleRetry()
      }
    })

    connection.value = conn
    return conn
  }

  /** 一定時間後に接続開始を再試行する */
  function scheduleRetry(): void {
    if (retryTimer !== null) {
      return
    }
    retryTimer = setTimeout(() => {
      retryTimer = null
      startConnection().catch((err: unknown) => {
        console.warn('SignalR の再接続に失敗しました', err)
      })
    }, RETRY_INTERVAL)
  }

  /**
   * Hub 接続を開始する（未接続の場合のみ）。
   * 既に接続中・接続済みの場合は何もせず既存の接続を返す。
   * `withAutomaticReconnect` は最初の接続の失敗を再試行しないため、失敗時はここで再試行を予約する。
   */
  async function startConnection(): Promise<HubConnection> {
    const conn = ensureConnection()
    if (conn.state === HubConnectionState.Disconnected) {
      connectionState.value = HubConnectionState.Connecting
      try {
        await conn.start()
        connectionState.value = HubConnectionState.Connected
        connectionLost.value = false
      } catch (err) {
        connectionState.value = HubConnectionState.Disconnected
        if (connection.value === conn) {
          connectionLost.value = true
          scheduleRetry()
        }
        throw err
      }
    }
    return conn
  }

  /** Hub 接続を停止して破棄する。 */
  async function stopConnection(): Promise<void> {
    if (retryTimer !== null) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
    const conn = connection.value
    if (conn) {
      connection.value = null
      connectionLost.value = false
      await conn.stop()
      connectionState.value = HubConnectionState.Disconnected
    }
  }

  return {
    appName,
    connection,
    connectionState,
    connectionLost,
    latestPower,
    ensureConnection,
    startConnection,
    stopConnection,
  }
})
