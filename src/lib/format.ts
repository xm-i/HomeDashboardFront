/** 金額を「1,234円」の形式に整形する（小数は四捨五入） */
export function formatYen(value: number): string {
  return `${Math.round(value).toLocaleString()}円`
}
