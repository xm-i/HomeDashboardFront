import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      // 全画面共通のレイアウト（サイドバー + メインコンテンツ）。
      component: AppLayout,
      children: [
        {
          path: '',
          name: 'home',
          // ダッシュボード TOP（Angular 版 dashboard-top 相当）。
          component: () => import('@/pages/HomePage.vue'),
        },
        {
          path: 'links',
          name: 'links',
          component: () => import('@/pages/links/LinksPage.vue'),
        },
        {
          path: 'kitchen',
          name: 'kitchen',
          component: () => import('@/pages/kitchen/KitchenPage.vue'),
        },
        {
          path: 'network',
          component: () => import('@/pages/network/NetworkPage.vue'),
          children: [
            {
              path: '',
              name: 'network',
              component: () => import('@/pages/network/NetworkTopPage.vue'),
            },
            {
              path: 'dhcp-leases',
              name: 'network-dhcp-leases',
              component: () => import('@/pages/network/DhcpLeasesPage.vue'),
            },
            {
              path: 'wake-on-lan',
              name: 'network-wake-on-lan',
              component: () => import('@/pages/network/WakeOnLanPage.vue'),
            },
          ],
        },
        {
          path: 'electric-power',
          component: () => import('@/pages/electric-power/ElectricPowerPage.vue'),
          children: [
            {
              path: '',
              name: 'electric-power',
              component: () => import('@/pages/electric-power/ElectricPowerTopPage.vue'),
            },
            {
              path: 'past',
              name: 'electric-power-past',
              component: () => import('@/pages/electric-power/ElectricPowerPastPage.vue'),
            },
          ],
        },
        {
          path: 'palmie',
          component: () => import('@/pages/palmie/PalmiePage.vue'),
          children: [
            {
              path: '',
              name: 'palmie',
              component: () => import('@/pages/palmie/PalmieTopPage.vue'),
            },
            {
              path: ':id',
              name: 'palmie-course',
              component: () => import('@/pages/palmie/PalmieCoursePage.vue'),
            },
          ],
        },
        {
          path: 'financial',
          component: () => import('@/pages/financial/FinancialPage.vue'),
          children: [
            {
              // 家計簿の更新 API の廃止で Top に表示する内容がなくなったため、資産ページへ転送する。
              path: '',
              name: 'financial',
              redirect: { name: 'financial-asset' },
            },
            {
              path: 'asset',
              name: 'financial-asset',
              component: () => import('@/pages/financial/AssetPage.vue'),
            },
            {
              path: 'expense',
              name: 'financial-expense',
              component: () => import('@/pages/financial/ExpensePage.vue'),
            },
            {
              path: 'income',
              name: 'financial-income',
              component: () => import('@/pages/financial/IncomePage.vue'),
            },
            {
              path: 'investment',
              name: 'financial-investment',
              component: () => import('@/pages/financial/InvestmentPage.vue'),
            },
          ],
        },
      ],
    },
    {
      // 廃止したページ（アクアリウム・設定）のブックマーク等、存在しない URL は TOP へ転送する。
      path: '/:pathMatch(.*)*',
      redirect: { name: 'home' },
    },
  ],
})

export default router
