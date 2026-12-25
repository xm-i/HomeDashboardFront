/** Wake on LAN の対象デバイス */
export interface WakeOnLanTarget {
  macAddress: string
  deviceName: string
}

/** Wake on LAN の対象デバイスの起動状態 */
export interface WakeOnLanTargetStatus {
  macAddress: string
  /** ping に応答したか */
  isAlive: boolean
}
