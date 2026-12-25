<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import Panel from '@/components/common/Panel.vue'
import type { Transaction } from '@/models/transaction.model'
import type { Condition } from '@/models/condition.model'

/**
 * 収入生データ表示テーブル。
 * Angular 版 `app-income-raw-data-viewer` を移植する。
 * - 収入（amount>0）をフィルター条件で絞り込み、日付昇順で表示する。
 */
const props = defineProps<{
  /** 取引履歴生データ */
  transactions: Transaction[]
  /** 絞り込み条件 */
  filterCondition?: Condition<Transaction> | null
}>()

/** 表示用テーブルデータ */
const tableData = computed<Transaction[]>(() =>
  props.transactions
    .filter((x) => x.amount > 0)
    .filter((x) => props.filterCondition?.condition(x) ?? true)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
)

/** 合計金額 */
const totalAmount = computed<number>(() => tableData.value.reduce((s, x) => s + x.amount, 0))
</script>

<template>
  <Panel class="p-2 md:p-3">
    <div class="max-h-[240px] overflow-auto">
      <table class="data-table min-w-[760px]">
        <thead class="sticky top-0 bg-card">
          <tr>
            <th class="w-[120px]">日付</th>
            <th class="w-[110px] text-right">金額</th>
            <th class="w-[150px]">大カテゴリ</th>
            <th class="w-[150px]">中カテゴリ</th>
            <th>詳細</th>
            <th class="w-[120px]">メモ</th>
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
            <td>{{ item.largeCategory }}</td>
            <td>{{ item.middleCategory }}</td>
            <td class="break-words">{{ item.content }}</td>
            <td class="text-muted-foreground">{{ item.memo }}</td>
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
