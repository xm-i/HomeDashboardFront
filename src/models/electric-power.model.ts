/** 電力使用量（SignalR: electric-power-received） */
export interface ElectricPower {
  timeStamp: string
  electricPower: number
}

/** 1 日の電力使用量 */
export interface DailyElectricEnergy {
  /** 日付（YYYY-MM-DD） */
  date: string
  /** 使用量（kWh） */
  energy: number
}
