<script setup lang="ts">
import type { PowerStatus } from '@/composables/useCurrentPower'

/**
 * 現在の消費電力の表示（値・1 時間あたりの料金・計測時刻・受信状態）。
 * TOP ページと電力ページで共用する。値は `useCurrentPower` から受け取る。
 */
defineProps<{
  /** 計測時刻（未受信時は空文字） */
  measuredAt: string
  /** 消費電力（W）の表示文字列 */
  powerText: string
  /** 1 時間あたりの電気料金（円）の表示文字列 */
  pricePerHourText: string
  /** 受信状態 */
  status: PowerStatus
}>()
</script>

<template>
  <div class="space-y-1">
    <div class="text-foreground">
      <span class="text-3xl font-bold tabular-nums">{{ powerText }}</span> W
      <span class="text-muted-foreground">（{{ pricePerHourText }}円/h）</span>
    </div>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span
        class="inline-flex items-center gap-1.5"
        :class="status.type === 'live' ? 'text-muted-foreground' : 'text-yellow-500'"
      >
        <span
          class="size-2 rounded-full"
          :class="status.type === 'live' ? 'bg-emerald-400' : 'bg-yellow-500'"
        />
        {{ status.text }}
      </span>
      <span v-if="measuredAt" class="text-muted-foreground">{{ measuredAt }}</span>
    </div>
  </div>
</template>
