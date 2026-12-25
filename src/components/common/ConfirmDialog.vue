<script setup lang="ts">
import { Button } from '@/components/ui/button'

/**
 * 取り消せない操作の前に出す確認ダイアログ。
 * 表示・非表示は呼び出し側が v-if で切り替える。
 */
defineProps<{
  /** 見出し */
  title: string
  /** 確認する内容 */
  message: string
  /** 実行ボタンの文言 */
  confirmLabel: string
  /** 実行中かどうか */
  busy?: boolean
  /** 失敗時のメッセージ（失敗していなければ null） */
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  /** 実行ボタンが押されたことを通知する */
  (e: 'confirm'): void
  /** キャンセルされたことを通知する */
  (e: 'cancel'): void
}>()
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="emit('cancel')"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      :aria-label="title"
      class="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
    >
      <h3 class="text-lg font-semibold">{{ title }}</h3>
      <p class="text-sm text-muted-foreground">{{ message }}</p>
      <p v-if="errorMessage" role="alert" class="text-sm text-red-400">{{ errorMessage }}</p>
      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" @click="emit('cancel')">キャンセル</Button>
        <Button type="button" variant="destructive" :disabled="busy" @click="emit('confirm')">
          {{ confirmLabel }}
        </Button>
      </div>
    </div>
  </div>
</template>
