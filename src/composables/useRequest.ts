import { ref, type Ref } from 'vue'

/** `useRequest` の戻り値 */
export interface RequestHandle {
  /** 取得中かどうか */
  loading: Ref<boolean>
  /** 失敗時のメッセージ（成功時は null） */
  errorMessage: Ref<string | null>
  /**
   * 取得を実行する。成功したら結果を onSuccess へ渡して true を返す。
   * 失敗、または後から実行した取得に追い越された場合は false を返す。
   */
  run: <T>(request: () => Promise<T>, onSuccess: (result: T) => void) => Promise<boolean>
}

/**
 * API 取得の「取得中・失敗」を画面に出すための Composable。
 * - 結果と状態を `RequestStatus` コンポーネントへ渡して表示する。
 * - 条件を続けて変更したとき、遅れて届いた古い応答で新しい結果を上書きしない。
 * @param failureMessage 失敗時に表示するメッセージ
 */
export function useRequest(failureMessage: string): RequestHandle {
  const loading = ref(false)
  const errorMessage = ref<string | null>(null)
  /** 最後に開始した取得の番号 */
  let latestId = 0

  async function run<T>(
    request: () => Promise<T>,
    onSuccess: (result: T) => void,
  ): Promise<boolean> {
    const id = ++latestId
    loading.value = true
    try {
      const result = await request()
      if (id !== latestId) {
        return false
      }
      onSuccess(result)
      errorMessage.value = null
      return true
    } catch (err: unknown) {
      if (id === latestId) {
        console.error(failureMessage, err)
        errorMessage.value = failureMessage
      }
      return false
    } finally {
      if (id === latestId) {
        loading.value = false
      }
    }
  }

  return { loading, errorMessage, run }
}
