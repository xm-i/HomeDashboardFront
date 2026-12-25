<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

/**
 * 汎用パネル（カード）コンポーネント。
 * Angular 版 `app-panel`（nz-card によるラッパー）を shadcn-vue のカード調スタイルで再現する。
 * 枠線は使わず、背景との明るさの差で区切る。既定スロットに内容を差し込む。
 */
const props = defineProps<{
  /** 追加のクラス。余白などの既定値はここで上書きできる */
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div :class="cn('rounded-xl bg-card p-4 text-card-foreground md:p-6', props.class)">
    <slot />
  </div>
</template>
