<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Power } from 'lucide-vue-next'
import HomeCard from './HomeCard.vue'
import RequestStatus from '@/components/common/RequestStatus.vue'
import { Button } from '@/components/ui/button'
import { useRequest } from '@/composables/useRequest'
import { networkApi } from '@/services/network'
import type { WakeOnLanTarget } from '@/models/wake-on-lan-target.model'

/**
 * PC の起動カード。Wake on LAN に登録済みの機器へ、1 タップでマジックパケットを送る。
 */

/** 機器一覧。未取得時は null */
const targets = ref<WakeOnLanTarget[] | null>(null)

/** 送信中の機器の MAC アドレス */
const sendingMacAddress = ref<string | null>(null)

/** 送信結果 */
const result = ref<{ macAddress: string; ok: boolean } | null>(null)

const { loading, errorMessage, run } = useRequest('機器一覧の取得に失敗しました')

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
  result.value = { macAddress: target.macAddress, ok }
  sendingMacAddress.value = null
}

onMounted(reload)
</script>

<template>
  <HomeCard title="PCの起動" to="/network/wake-on-lan">
    <ul v-if="targets && targets.length > 0" class="space-y-2">
      <li
        v-for="target in targets"
        :key="target.macAddress"
        class="flex items-center justify-between gap-3"
      >
        <span class="min-w-0 truncate text-sm">{{ target.deviceName }}</span>
        <span class="flex shrink-0 items-center gap-2">
          <span
            v-if="result?.macAddress === target.macAddress"
            role="status"
            class="text-xs"
            :class="result.ok ? 'text-emerald-400' : 'text-red-400'"
          >
            {{ result.ok ? '送信しました' : '送信に失敗しました' }}
          </span>
          <Button
            variant="outline"
            size="sm"
            :disabled="sendingMacAddress !== null"
            :aria-label="`${target.deviceName}を起動`"
            @click="wake(target)"
          >
            <Power class="size-4" />
            起動
          </Button>
        </span>
      </li>
    </ul>
    <div v-else-if="targets" class="text-sm text-muted-foreground">登録済みの機器がありません</div>
    <RequestStatus
      :loading="loading && targets === null"
      :error-message="errorMessage"
      @retry="reload"
    />
  </HomeCard>
</template>
