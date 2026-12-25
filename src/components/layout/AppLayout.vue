<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { onKeyStroke } from '@vueuse/core'
import { Menu } from 'lucide-vue-next'
import AppSidebar from './AppSidebar.vue'

/**
 * アプリ全体のレイアウト。
 * Angular 版 `nz-layout`（sider + content）を、サイドバー + メインコンテンツで再現する。
 * メインコンテンツには子ルートが `RouterView` で差し込まれる。
 *
 * スマホ幅（md 未満）ではサイドバーを隠し、上部バーのボタンで重ねて開く。
 */

const route = useRoute()

/** スマホ幅でメニューを開いているかどうか（md 以上では使わない） */
const menuOpen = ref(false)

/** メニューを開くボタン（閉じたときにフォーカスを戻す） */
const menuButton = ref<HTMLButtonElement | null>(null)

/** メニューを閉じる */
async function closeMenu(): Promise<void> {
  if (!menuOpen.value) {
    return
  }
  menuOpen.value = false
  await nextTick()
  menuButton.value?.focus()
}

onKeyStroke('Escape', () => void closeMenu())

// ページを移動したらメニューを閉じる
watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)
</script>

<template>
  <div class="flex h-dvh flex-col overflow-hidden bg-background text-foreground md:flex-row">
    <!-- スマホ幅の上部バー -->
    <header class="flex h-12 shrink-0 items-center gap-2 px-2 md:hidden">
      <button
        ref="menuButton"
        type="button"
        aria-label="メニューを開く"
        aria-controls="app-sidebar"
        :aria-expanded="menuOpen"
        class="flex size-10 items-center justify-center rounded-md hover:bg-accent"
        @click="menuOpen = true"
      >
        <Menu class="size-5" />
      </button>
      <span class="truncate font-semibold">Home Dashboard</span>
    </header>

    <!-- スマホ幅でメニューを開いている間の背景 -->
    <div v-if="menuOpen" class="fixed inset-0 z-40 bg-black/60 md:hidden" @click="closeMenu" />

    <AppSidebar
      id="app-sidebar"
      :overlay="menuOpen"
      class="md:flex"
      :class="menuOpen ? 'fixed inset-y-0 left-0 z-50 flex md:static' : 'hidden'"
      @navigate="closeMenu"
    />

    <main class="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 pb-6 pt-1 md:py-6 md:pl-2 md:pr-7">
      <RouterView />
    </main>
  </div>
</template>
