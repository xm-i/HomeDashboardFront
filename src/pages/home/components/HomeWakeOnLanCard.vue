<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useDocumentVisibility, useIntervalFn } from '@vueuse/core'
import { Power } from 'lucide-vue-next'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { Button } from '@/components/ui/button'
import { useRequest } from '@/composables/useRequest'
import { networkApi } from '@/services/network'
import { PC_BOOT_TIMEOUT, PC_STATUS_INTERVAL } from '../constants'
import type { WakeOnLanTarget } from '@/models/wake-on-lan-target.model'

/**
 * PC の起動カード。Wake on LAN に登録済みの機器へ、1 タップでマジックパケットを送る。
 * 機器ごとの起動状態を定期的に確認し、送ったあとに起動したかどうかも表示する。
 */

/** 機器一覧。未取得時は null */
const targets = ref<WakeOnLanTarget[] | null>(null)

/** 送信中の機器の MAC アドレス */
const sendingMacAddress = ref<string | null>(null)

/** 送信結果 */
const result = ref<{ macAddress: string; ok: boolean; sentAt: number } | null>(null)

/** MAC アドレスごとの起動状態（起動中なら true）。未取得時、または取得に失敗したときは null */
const statuses = ref<Map<string, boolean> | null>(null)

/** 起動状態を最後に確認した時刻 */
const checkedAt = ref(0)

const { loading, errorMessage, run } = useRequest('機器一覧の取得に失敗しました')
const statusRequest = useRequest('起動状態の取得に失敗しました')
const visibility = useDocumentVisibility()

/** 起動状態を取得する */
async function reloadStatuses(): Promise<void> {
  await statusRequest.run(networkApi.getWakeOnLanTargetStatuses, (list) => {
    statuses.value = new Map(list.map((x) => [x.macAddress, x.isAlive]))
    checkedAt.value = Date.now()
  })
  if (statusRequest.errorMessage.value !== null) {
    // 古い状態を表示し続けない
    statuses.value = null
  }
}

/** 送信結果の表示文言。起動を確認できたら何も表示しない */
function resultText(target: WakeOnLanTarget): string {
  if (result.value?.macAddress !== target.macAddress) {
    return ''
  }
  if (!result.value.ok) {
    return '送信に失敗しました'
  }
  if (statuses.value === null) {
    return '送信しました'
  }
  if (statuses.value.get(target.macAddress)) {
    return ''
  }
  return checkedAt.value - result.value.sentAt < PC_BOOT_TIMEOUT
    ? '起動を待っています…'
    : 'まだ応答がありません'
}

/** 機器一覧を取得する */
async function reload(): Promise<void> {
  await run(networkApi.getWakeOnLanTargets, (list) => {
    targets.value = list
  })
}

/** 指定した機器へマジックパケットを送信する */
async function wake(target: WakeOnLanTarget): Promise<void> {
  sendingMacAddress.value = target.macAddress
  result.value = null
  let ok = false
  try {
    ok = (await networkApi.sendMagicPacket(target.macAddress)) === true
  } catch (err: unknown) {
    console.error('マジックパケットの送信に失敗しました', err)
  }
  result.value = { macAddress: target.macAddress, ok, sentAt: Date.now() }
  sendingMacAddress.value = null
}

onMounted(reload)

// 画面を見ていない間は確認しない。戻ってきたらすぐに確認する。
const { pause, resume } = useIntervalFn(() => void reloadStatuses(), PC_STATUS_INTERVAL, {
  immediate: false,
  immediateCallback: true,
})
watch(visibility, (state) => (state === 'visible' ? resume() : pause()), { immediate: true })
</script>

<template>
  <HomeCard title="PCの起動" to="/network/wake-on-lan">
    <ul v-if="targets && targets.length > 0" class="mt-2 divide-y divide-border">
      <li
        v-for="target in targets"
        :key="target.macAddress"
        class="flex items-center justify-between gap-3 py-3"
      >
        <span class="min-w-0">
          <span class="block truncate text-sm">{{ target.deviceName }}</span>
          <span
            v-if="statuses"
            class="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[13px] text-muted-foreground"
          >
            <span
              aria-hidden="true"
              class="size-2 shrink-0 rounded-full"
              :class="statuses.get(target.macAddress) ? 'bg-positive' : 'bg-muted-foreground/50'"
            />
            {{ statuses.get(target.macAddress) ? '起動中' : '応答なし' }}
          </span>
          <span
            v-if="resultText(target)"
            role="status"
            class="mt-0.5 block text-[13px]"
            :class="result?.ok ? 'text-muted-foreground' : 'text-negative'"
          >
            {{ resultText(target) }}
          </span>
        </span>
        <Button
          variant="secondary"
          class="shrink-0 px-3.5 font-normal"
          :disabled="sendingMacAddress !== null"
          :aria-label="`${target.deviceName}を起動`"
          @click="wake(target)"
        >
          <Power class="size-4" />
          起動
        </Button>
      </li>
    </ul>
    <div v-else-if="targets" class="mt-3 text-sm text-muted-foreground">
      登録済みの機器がありません
    </div>
    <RequestStatus
      class="mt-3"
      :loading="loading && targets === null"
      :error-message="errorMessage"
      @retry="reload"
    />
    <RequestStatus
      v-if="targets && targets.length > 0"
      class="mt-3"
      :error-message="statusRequest.errorMessage.value"
      @retry="reloadStatuses"
    />
  </HomeCard>
</template>
