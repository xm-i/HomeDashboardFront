<script setup lang="ts" generic="T extends string | number">
/**
 * 表示の切り替えボタン。並んだ選択肢から 1 つを選ぶ。
 */
defineProps<{
  /** 選択肢 */
  options: { value: T; label: string }[]
  /** 何を切り替えるか（読み上げ用） */
  ariaLabel: string
}>()

/** 選択中の値 */
const model = defineModel<T>({ required: true })
</script>

<template>
  <div role="group" :aria-label="ariaLabel" class="inline-flex rounded-md bg-muted p-1">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="model === option.value"
      class="h-8 rounded-sm px-3 text-sm transition-colors"
      :class="
        model === option.value
          ? 'bg-foreground/15 text-foreground'
          : 'text-muted-foreground hover:text-foreground'
      "
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
