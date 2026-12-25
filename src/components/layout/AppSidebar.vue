<script setup lang="ts">
import { computed, ref, watch, type FunctionalComponent } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import {
  Home,
  Wallet,
  Network,
  Zap,
  BookOpen,
  Video,
  Link as LinkIcon,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-vue-next'

/** 単独リンクのメニュー項目 */
interface MenuLink {
  type: 'link'
  label: string
  to: string
  icon: FunctionalComponent
}

/** サブメニュー（子リンクを持つ）項目 */
interface MenuGroup {
  type: 'group'
  label: string
  icon: FunctionalComponent
  children: { label: string; to: string }[]
}

type MenuItem = MenuLink | MenuGroup

/**
 * サイドメニュー定義。
 * Angular 版 `dashboard.component.html` の nz-menu 構成を忠実に再現する。
 */
const menu: MenuItem[] = [
  { type: 'link', label: 'トップ', to: '/', icon: Home },
  {
    type: 'group',
    label: '家計簿',
    icon: Wallet,
    children: [
      { label: '資産', to: '/financial/asset' },
      { label: '支出', to: '/financial/expense' },
      { label: '収入', to: '/financial/income' },
      { label: '投資', to: '/financial/investment' },
    ],
  },
  {
    type: 'group',
    label: 'ネットワーク',
    icon: Network,
    children: [
      { label: 'DHCP払い出し中リスト', to: '/network/dhcp-leases' },
      { label: 'Wake on LAN', to: '/network/wake-on-lan' },
    ],
  },
  {
    type: 'group',
    label: '電力',
    icon: Zap,
    children: [
      { label: 'Top', to: '/electric-power' },
      { label: '過去分', to: '/electric-power/past' },
    ],
  },
  { type: 'link', label: 'キッチン', to: '/kitchen', icon: BookOpen },
  { type: 'link', label: 'パルミー', to: '/palmie', icon: Video },
  { type: 'link', label: 'リンク', to: '/links', icon: LinkIcon },
]

const props = defineProps<{
  /** スマホ幅で重ねて開いているかどうか（折りたたみ状態によらずラベルを表示する） */
  overlay?: boolean
}>()

const emit = defineEmits<{
  /** メニューのリンクが押されたことを通知する（表示中のページへのリンクでも通知する） */
  (e: 'navigate'): void
}>()

const route = useRoute()

/** サイドバーの折りたたみ状態（nzCollapsible 相当） */
const collapsed = ref(false)

/** 開いているサブメニューのラベル集合 */
const openGroups = ref<Set<string>>(new Set())

/** 指定パスが現在のルートに含まれるか（親子のアクティブ判定に使用） */
function isActivePath(to: string): boolean {
  if (to === '/') {
    return route.path === '/'
  }
  return route.path === to || route.path.startsWith(`${to}/`)
}

/**
 * サブメニュー内のリンクが表示中のページのものか。
 * 「/electric-power」と「/electric-power/past」のように前方一致するリンクが並ぶときは、いちばん長く一致する方だけにする。
 */
function isActiveChild(group: MenuGroup, to: string): boolean {
  return (
    isActivePath(to) &&
    !group.children.some((child) => child.to.length > to.length && isActivePath(child.to))
  )
}

/** サブメニューが現在のルートにマッチしているか */
function isGroupActive(group: MenuGroup): boolean {
  return group.children.some((child) => isActivePath(child.to))
}

/** サブメニューの開閉を切り替える */
function toggleGroup(label: string): void {
  const next = new Set(openGroups.value)
  if (next.has(label)) {
    next.delete(label)
  } else {
    next.add(label)
  }
  openGroups.value = next
}

/** 折りたたみを切り替える */
function toggleCollapsed(): void {
  collapsed.value = !collapsed.value
}

/** 現在ルートにマッチするサブメニューを自動的に開く */
watch(
  () => route.path,
  () => {
    const next = new Set(openGroups.value)
    for (const item of menu) {
      if (item.type === 'group' && isGroupActive(item)) {
        next.add(item.label)
      }
    }
    openGroups.value = next
  },
  { immediate: true },
)

/** 折りたたみ時はサブメニューを閉じた表示にする */
const showLabels = computed(() => props.overlay || !collapsed.value)
</script>

<template>
  <aside
    class="h-full flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200"
    :class="showLabels ? 'w-56' : 'w-[72px]'"
  >
    <!-- ロゴ領域 -->
    <div class="flex h-16 shrink-0 items-center gap-3 px-6 text-sidebar-accent-foreground">
      <Home class="size-5 shrink-0" />
      <span v-if="showLabels" class="truncate font-semibold">Home Dashboard</span>
    </div>

    <!-- メニュー -->
    <nav class="flex-1 overflow-y-auto px-3 pb-2">
      <ul class="flex flex-col gap-1">
        <li v-for="item in menu" :key="item.label">
          <!-- 単独リンク -->
          <RouterLink
            v-if="item.type === 'link'"
            :to="item.to"
            class="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            :class="
              isActivePath(item.to)
                ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                : ''
            "
            :title="collapsed ? item.label : undefined"
            @click="emit('navigate')"
          >
            <component :is="item.icon" class="size-4 shrink-0" />
            <span v-if="showLabels" class="truncate">{{ item.label }}</span>
          </RouterLink>

          <!-- サブメニュー -->
          <template v-else>
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              :class="
                isGroupActive(item)
                  ? 'font-medium text-sidebar-accent-foreground'
                  : ''
              "
              :title="collapsed ? item.label : undefined"
              @click="toggleGroup(item.label)"
            >
              <component :is="item.icon" class="size-4 shrink-0" />
              <span v-if="showLabels" class="flex-1 truncate text-left">{{ item.label }}</span>
              <ChevronDown
                v-if="showLabels"
                class="size-4 shrink-0 transition-transform"
                :class="openGroups.has(item.label) ? 'rotate-180' : ''"
              />
            </button>

            <ul
              v-show="showLabels && openGroups.has(item.label)"
              class="mt-1 flex flex-col gap-0.5"
            >
              <li v-for="child in item.children" :key="child.to">
                <RouterLink
                  :to="child.to"
                  class="block whitespace-nowrap rounded-md py-2 pl-10 pr-1 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  :class="
                    isActiveChild(item, child.to)
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : ''
                  "
                  @click="emit('navigate')"
                >
                  {{ child.label }}
                </RouterLink>
              </li>
            </ul>
          </template>
        </li>
      </ul>
    </nav>

    <!-- 折りたたみトグル（スマホ幅では重ねて開くため不要） -->
    <div class="hidden shrink-0 p-3 md:block">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        @click="toggleCollapsed"
      >
        <ChevronsRight v-if="collapsed" class="size-4" />
        <template v-else>
          <ChevronsLeft class="size-4" />
          <span>折りたたむ</span>
        </template>
      </button>
    </div>
  </aside>
</template>
