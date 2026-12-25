<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ChevronRight } from 'lucide-vue-next'
import Panel from '@/components/common/Panel.vue'

/**
 * TOP ページのカード。見出しから各機能の詳細ページへ移動できる。
 */
defineProps<{
  /** 見出し */
  title: string
  /** 詳細ページのパス */
  to: string
}>()
</script>

<template>
  <Panel class="space-y-3">
    <h2 class="text-sm font-medium text-muted-foreground">
      <RouterLink :to="to" class="inline-flex items-center gap-1 hover:text-foreground">
        {{ title }}
        <ChevronRight class="size-4" />
      </RouterLink>
    </h2>
    <slot />
  </Panel>
</template>
