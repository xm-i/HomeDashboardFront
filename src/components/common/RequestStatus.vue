<script setup lang="ts">
import { Button } from '@/components/ui/button'

/**
 * API 取得の状態表示。
 * 失敗時はメッセージと再試行ボタン、取得中は「読み込み中」を表示し、それ以外は何も表示しない。
 */
defineProps<{
  /** 取得中かどうか */
  loading?: boolean
  /** 失敗時のメッセージ（失敗していなければ null） */
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  /** 再試行ボタンが押されたことを通知する */
  (e: 'retry'): void
}>()
</script>

<template>
  <div
    v-if="errorMessage"
    role="alert"
    class="flex flex-wrap items-center gap-3 text-sm text-negative"
  >
    <span>{{ errorMessage }}</span>
    <Button
      type="button"
      variant="secondary"
      size="sm"
      class="text-foreground"
      :disabled="loading"
      @click="emit('retry')"
    >
      再試行
    </Button>
  </div>
  <div v-else-if="loading" role="status" class="text-sm text-muted-foreground">読み込み中…</div>
</template>
