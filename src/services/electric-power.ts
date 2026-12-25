import { http } from '@/lib/http'
import type { DailyElectricEnergy, ElectricPower } from '@/models/electric-power.model'

/**
 * 電力使用量の REST API。
 * Angular 版 `electric-power.service.ts`（ElectricPowerApiService）のエンドポイントを移植。
 * リアルタイム更新（electric-power-received）は `useSignalR` を利用する。
 */
export const electricPowerApi = {
  /**
   * 指定期間の電力消費量リストを取得する。
   * @param from 開始日時（"YYYY-MM-DD HH:mm:ss"）
   * @param to 終了日時（"YYYY-MM-DD HH:mm:ss"）
   * @param period 集計間隔（秒）。指定すると間隔ごとの平均値を取得する
   */
  getElectricPowerConsumptionList: (from: string, to: string, period?: number) =>
    http.get<ElectricPower[]>('api/electric-power-api/get-electric-power-consumption-list', {
      params: { from, to, period },
    }),

  /**
   * 指定期間の 1 日ごとの電力使用量（kWh）を取得する。
   * @param from 開始日（"YYYY-MM-DD"）
   * @param to 終了日（"YYYY-MM-DD"、この日を含む）
   */
  getDailyElectricEnergyList: (from: string, to: string) =>
    http.get<DailyElectricEnergy[]>('api/electric-power-api/get-daily-electric-energy-list', {
      params: { from, to },
    }),
}
