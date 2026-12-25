<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next'

/** リンク項目 */
interface LinkItem {
  /** 表示タイトル */
  title: string
  /** 遷移先 URL */
  url: string
  /** アイコンファイル名（public/icons/ 配下） */
  icon: string
}

/** リンクカテゴリ */
interface LinkCategory {
  /** カテゴリ見出し */
  title: string
  /** カテゴリ内のリンク一覧 */
  items: LinkItem[]
}

/** 静的アセットのベース URL */
const baseUrl = import.meta.env.BASE_URL

/**
 * リンク集データ。
 * タイトル・管理画面 URL・アイコンをまとめる。
 */
const categories: LinkCategory[] = [
  {
    title: 'Web サービス',
    items: [
      { title: 'ホームダッシュボード', url: 'https://dashboard.home.internal/', icon: 'dashboard.ico' },
      { title: 'Jenkins', url: 'https://jenkins.home.internal/', icon: 'jenkins.svg' },
      { title: 'Grafana', url: 'https://monitor.home.internal/', icon: 'grafana.svg' },
      { title: 'EPGStation', url: 'https://recorder.home.internal/', icon: 'epgstation.png' },
      { title: 'Rundeck', url: 'https://rundeck.home.internal/', icon: 'rundeck.svg' },
      { title: 'Pinpon', url: 'https://pinpon.home.internal/', icon: 'pinpon.svg' },
      { title: 'SonarQube', url: 'https://sonarqube.home.internal/', icon: 'sonarqube.svg' },
      { title: 'AdGuard Home', url: 'https://dnsfilter.home.internal/', icon: 'adguard-home.svg' },
    ],
  },
  {
    title: '監視・ツール',
    items: [
      { title: 'DHCP リース一覧', url: 'http://dns-server.internal/', icon: 'dhcp.ico' },
      { title: 'Prometheus', url: 'http://watch-server.internal:9090/', icon: 'prometheus.svg' },
      { title: 'Alertmanager', url: 'http://watch-server.internal:9093/', icon: 'alertmanager.svg' },
      { title: 'Mirakurun', url: 'http://recorder.internal:40772/', icon: 'mirakurun.svg' },
      { title: 'Proxmox VE', url: 'https://pve.home.internal/', icon: 'proxmox.svg' },
      {
        title: 'Proxmox Backup Server',
        url: 'https://pbs.home.internal/',
        icon: 'proxmox-backup-server.svg',
      },
    ],
  },
  {
    title: 'ネットワーク機器・NAS',
    items: [
      { title: 'Yamaha RTX1210', url: 'http://rtx1210.internal/', icon: 'yamaha.ico' },
      { title: 'NETGEAR XS708T', url: 'http://xs708t.internal/', icon: 'netgear.svg' },
      { title: 'ASUSTOR NAS', url: 'http://nas-management.internal/', icon: 'asustor.svg' },
      { title: 'Buffalo WXR-5950AX12', url: 'http://wxr-5950ax12.internal/', icon: 'buffalo.png' },
    ],
  },
]
</script>

<template>
  <div class="flex flex-col gap-6 p-4 md:p-6">
    <h2 class="text-xl font-semibold">リンク</h2>

    <section v-for="category in categories" :key="category.title" class="flex flex-col gap-3">
      <h3 class="text-sm font-medium text-muted-foreground">{{ category.title }}</h3>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <a
          v-for="item in category.items"
          :key="item.url"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          class="group flex items-center gap-3.5 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm transition-colors hover:border-ring/50 hover:bg-accent/40"
        >
          <div class="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted/40 p-1.5">
            <img
              :src="`${baseUrl}icons/${item.icon}`"
              :alt="item.title"
              class="size-full object-contain"
              loading="lazy"
            />
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-sm font-semibold text-foreground">{{ item.title }}</span>
              <ExternalLink
                class="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
              />
            </div>
            <span class="truncate font-mono text-xs text-muted-foreground">
              {{ item.url }}
            </span>
          </div>
        </a>
      </div>
    </section>
  </div>
</template>
