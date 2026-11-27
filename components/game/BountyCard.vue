<script setup lang="ts">
import { computed } from 'vue'
import { Coins, RefreshCw, Sparkles } from 'lucide-vue-next'
import { useBountyStore } from '~/composable/useBounties'
import { SKILL_META, formatNumber } from '~/lib/game'
import type { Bounty } from '~/types'

const props = withDefaults(defineProps<{ bounty: Bounty, compact?: boolean }>(), { compact: false })
const bountyStore = useBountyStore()

const kindStyles: Record<string, { label: string, classes: string }> = {
  gather: { label: 'Gather', classes: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300' },
  cook: { label: 'Cook', classes: 'border-rose-400/25 bg-rose-400/10 text-rose-300' },
  burn: { label: 'Burn', classes: 'border-orange-400/25 bg-orange-400/10 text-orange-300' },
  kill: { label: 'Slay', classes: 'border-red-400/25 bg-red-400/10 text-red-300' },
}

const style = computed(() => kindStyles[props.bounty.kind] ?? kindStyles.gather)
const ready = computed(() => props.bounty.progress >= props.bounty.required)
const percent = computed(() => Math.min(100, (props.bounty.progress / props.bounty.required) * 100))
const skillLabel = computed(() => SKILL_META[props.bounty.skillName]?.label ?? props.bounty.skillName)
</script>

<template>
  <article
    class="relative flex flex-col gap-2.5 rounded-xl border p-3.5 transition-colors"
    :class="ready
      ? 'ready-pulse border-ember-400/40 bg-ember-400/[0.07]'
      : 'border-white/[0.07] bg-black/20'"
  >
    <div class="flex items-start gap-2.5">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-xl"
        :class="ready ? 'border-ember-400/30 bg-ember-400/10' : 'border-white/[0.07] bg-black/25'"
      >
        {{ bounty.icon }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <span
            class="rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
            :class="style.classes"
          >
            {{ style.label }}
          </span>
          <span class="truncate text-[10px] text-parchment-faint">Contract</span>
        </div>
        <p class="mt-1 truncate text-xs font-medium text-parchment">
          {{ style.label }} {{ bounty.required }}× {{ bounty.targetName }}
        </p>
      </div>
      <div class="text-right">
        <div
          class="text-xs font-bold tabular-nums"
          :class="ready ? 'text-ember-300' : 'text-parchment-muted'"
        >
          {{ Math.min(bounty.progress, bounty.required) }}/{{ bounty.required }}
        </div>
        <div class="stat-label">
          done
        </div>
      </div>
    </div>

    <div class="h-1.5 overflow-hidden rounded-full bg-black/50">
      <div
        class="h-full rounded-full transition-[width] duration-300"
        :class="ready ? 'bg-gradient-to-r from-ember-300 to-ember-600' : 'bg-gradient-to-r from-moss-400 to-moss-600'"
        :style="{ width: `${percent}%` }"
      />
    </div>

    <div
      v-if="!compact"
      class="flex items-center justify-between gap-2"
    >
      <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
        <span class="inline-flex items-center gap-1 text-ember-300">
          <Coins class="h-3 w-3" />{{ formatNumber(bounty.rewardGold) }}
        </span>
        <span class="inline-flex items-center gap-1 text-moss-300">
          <Sparkles class="h-3 w-3" />{{ formatNumber(bounty.rewardXp) }} {{ skillLabel }}
        </span>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          v-if="!ready"
          class="rounded-md p-1 text-parchment-faint transition-colors hover:bg-white/5 hover:text-parchment"
          title="Reroll for 25 gold"
          @click="bountyStore.reroll(bounty.id)"
        >
          <RefreshCw class="h-3 w-3" />
        </button>
        <button
          class="btn-primary !px-2.5 !py-1 !text-[10px]"
          :disabled="!ready"
          @click="bountyStore.claim(bounty.id)"
        >
          Claim
        </button>
      </div>
    </div>

    <div
      v-else
      class="flex items-center justify-between"
    >
      <span class="inline-flex items-center gap-1 text-[10px] text-ember-300">
        <Coins class="h-3 w-3" />{{ formatNumber(bounty.rewardGold) }}
        <span class="ml-1 text-moss-300">+{{ formatNumber(bounty.rewardXp) }} xp</span>
      </span>
      <button
        class="btn-primary !px-2 !py-0.5 !text-[9px]"
        :disabled="!ready"
        @click="bountyStore.claim(bounty.id)"
      >
        Claim
      </button>
    </div>
  </article>
</template>
