<script setup lang="ts">
import { RouterView } from 'vue-router'

/**
 * 電力機能のレイアウトラッパー。
 * Angular 版 `ElectricPowerComponent`（router-outlet のみ）を再現し、子ルートを差し込む。
 */
</script>

<template>
  <div class="p-4 md:p-6">
    <RouterView />
  </div>
</template>
