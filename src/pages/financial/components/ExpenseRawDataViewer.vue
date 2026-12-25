<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import Panel from '@/components/common/Panel.vue'
import { getLargeCategoryColor } from '../utils/util'
import type { Transaction } from '@/models/transaction.model'
import type { TransactionCondition } from '@/models/condition.model'

/**
 * 支出生データ表示テーブル。
 * Angular 版 `app-expense-raw-data-viewer` を移植する。
 * - 支出（amount<0）を正の値へ反転し、フィルター条件で絞り込んで日付降順に表示する。
 */
const props = defineProps<{
  /** 取引履歴生データ */
  transactions: Transaction[]
  /** フィルター条件 */
  filterCondition?: TransactionCondition | null
}>()

/** 表示用テーブルデータ */
const tableData = computed<Transaction[]>(() =>
  props.transactions
    .map((x) => ({ ...x, amount: -x.amount }))
    .filter((x) => x.amount > 0)
    .filter((x) => props.filterCondition?.condition(x) ?? true)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
)

/** 合計金額 */
const totalAmount = computed<number>(() => tableData.value.reduce((s, x) => s + x.amount, 0))
</script>

<template>
  <Panel class="p-2 md:p-3">
    <div class="max-h-[600px] overflow-auto">
      <table class="data-table min-w-[760px]">
        <thead class="sticky top-0 bg-card">
          <tr>
            <th class="w-[120px]">日付</th>
            <th class="w-[110px] text-right">金額</th>
            <th class="w-[150px]">大カテゴリ</th>
            <th class="w-[150px]">中カテゴリ</th>
            <th>詳細</th>
            <th class="w-[150px]">メモ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in tableData" :key="item.transactionId">
            <td class="whitespace-nowrap tabular-nums text-muted-foreground">
              {{ dayjs(item.date).format('YYYY-MM-DD') }}
            </td>
            <td class="whitespace-nowrap text-right tabular-nums">
              {{ item.amount.toLocaleString() }}円
            </td>
            <td>
              <span class="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  class="size-2.5 shrink-0 rounded-[3px]"
                  :style="{ backgroundColor: getLargeCategoryColor(item.largeCategory) }"
                />
                {{ item.largeCategory }}
              </span>
            </td>
            <td>{{ item.middleCategory }}</td>
            <td class="break-words">{{ item.content }}</td>
            <td class="text-muted-foreground" :title="item.memo">{{ item.memo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="border-t border-border px-3 pb-1 pt-3 text-sm">
      <span class="text-muted-foreground">合計</span>
      <span class="ml-4 tabular-nums">{{ totalAmount.toLocaleString() }}円</span>
    </div>
  </Panel>
</template>
