<script setup lang="ts">
import HomePowerCard from '@/pages/home/components/HomePowerCard.vue'
import HomeExpenseCard from '@/pages/home/components/HomeExpenseCard.vue'
import HomeAssetCard from '@/pages/home/components/HomeAssetCard.vue'
import HomeWakeOnLanCard from '@/pages/home/components/HomeWakeOnLanCard.vue'

/**
 * ダッシュボード TOP ページ。
 * 電力・今月の支出・資産の合計・PC の起動をカードで並べる。
 * カードごとに取得するため、一部の取得に失敗しても残りは表示される。
 */
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-4 p-4 md:grid-cols-2 md:p-6 2xl:grid-cols-4">
    <HomePowerCard />
    <HomeExpenseCard />
    <HomeAssetCard />
    <HomeWakeOnLanCard />
  </div>
</template>
