<script setup lang="ts">
import HomePowerCard from '@/pages/home/components/HomePowerCard.vue'
import HomeAssetCard from '@/pages/home/components/HomeAssetCard.vue'
import HomeExpenseCard from '@/pages/home/components/HomeExpenseCard.vue'
import HomeWakeOnLanCard from '@/pages/home/components/HomeWakeOnLanCard.vue'

/**
 * ダッシュボード TOP ページ。
 * 電力・資産の合計・今月の支出・PC の起動をカードで並べる。
 * カードごとに取得するため、一部の取得に失敗しても残りは表示される。
 */
</script>

<template>
  <div class="grid grid-flow-row-dense grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
    <HomePowerCard class="md:col-span-2" />
    <HomeAssetCard />
    <HomeExpenseCard class="md:col-span-2" />
    <HomeWakeOnLanCard />
  </div>
</template>
