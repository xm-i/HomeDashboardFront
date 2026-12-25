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
  <div>
    <div class="text-[46px] font-light leading-tight">
      {{ powerText }}<span class="ml-1.5 text-xl text-muted-foreground">W</span>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
      <span
        class="inline-flex items-center gap-1.5 whitespace-nowrap"
        :class="status.type === 'live' ? '' : 'text-warning'"
      >
        <span
          class="size-2 shrink-0 rounded-full"
          :class="status.type === 'live' ? 'bg-positive' : 'bg-warning'"
        />
        {{ status.text }}
      </span>
      <span>1時間あたり {{ pricePerHourText }}円</span>
      <span v-if="measuredAt" class="tabular-nums">{{ measuredAt }}</span>
    </div>
  </div>
</template>
