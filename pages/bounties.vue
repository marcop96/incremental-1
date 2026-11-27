<script setup lang="ts">
import { computed } from 'vue'
import { Coins, RefreshCw, ScrollText, Sparkles, Trophy } from 'lucide-vue-next'
import { useBountyStore } from '~/composable/useBounties'
import BountyCard from '~/components/game/BountyCard.vue'
import XpBar from '~/components/game/XpBar.vue'

const bountyStore = useBountyStore()

const ready = computed(() => bountyStore.readyCount)
</script>

<template>
  <div class="space-y-6">
    <!-- header -->
    <section class="panel relative overflow-hidden p-6 sm:p-8">
      <div class="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-ember-500/10 blur-3xl" />
      <ScrollText class="pointer-events-none absolute -bottom-10 right-2 h-48 w-48 text-white/[0.03]" />

      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div class="flex items-center gap-2 text-ember-400/90">
            <ScrollText class="h-4 w-4" />
            <p class="text-[10px] font-semibold uppercase tracking-[0.32em]">
              Contracts
            </p>
          </div>
          <h1 class="heading mt-3 text-3xl leading-tight text-glow sm:text-4xl">
            The bounty board.
          </h1>
          <p class="mt-3 max-w-xl text-sm leading-relaxed text-parchment-muted">
            Three standing contracts, always changing. Progress happens automatically as you
            gather, cook, burn, and fight. Claim a completed contract to draw a new one.
          </p>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2.5 text-center">
            <div class="heading text-lg font-semibold tabular-nums">
              {{ bountyStore.active.length }}
            </div>
            <div class="stat-label">
              active
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2.5 text-center">
            <div class="heading text-lg font-semibold tabular-nums text-ember-300">
              {{ ready }}
            </div>
            <div class="stat-label">
              ready
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2.5 text-center">
            <div class="heading text-lg font-semibold tabular-nums text-moss-300">
              {{ bountyStore.completed }}
            </div>
            <div class="stat-label">
              claimed
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- contracts -->
    <section
      v-if="bountyStore.active.length"
      class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      <BountyCard
        v-for="bounty in bountyStore.active"
        :key="bounty.id"
        :bounty="bounty"
      />
    </section>

    <section
      v-else
      class="panel flex flex-col items-center justify-center gap-2 px-6 py-16 text-center"
    >
      <div class="text-4xl">
        📜
      </div>
      <h2 class="heading text-lg font-semibold">
        The board is empty
      </h2>
      <p class="max-w-sm text-xs text-parchment-faint">
        New contracts should be pinned up shortly. Try gathering or fighting to pass the time.
      </p>
    </section>

    <!-- cache -->
    <section class="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5">
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ember-400/25 bg-ember-400/10 text-2xl">
        🎁
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <p class="text-xs font-semibold text-parchment">
            Contract cache
          </p>
          <span class="text-[10px] tabular-nums text-parchment-faint">{{ bountyStore.cacheProgress }}/5</span>
        </div>
        <div class="mt-2">
          <XpBar
            :value="(bountyStore.cacheProgress / 5) * 100"
            color="ember"
            size="sm"
            sheen
          />
        </div>
        <p class="mt-1.5 text-[10px] text-parchment-faint">
          Complete 5 contracts to open a cache containing {{ bountyStore.nextCacheReward }} gold.
        </p>
      </div>
    </section>

    <!-- rules -->
    <section class="panel grid gap-4 p-5 sm:grid-cols-3">
      <div class="flex gap-3">
        <Sparkles class="mt-0.5 h-4 w-4 shrink-0 text-moss-300" />
        <div>
          <h3 class="text-xs font-semibold text-parchment">
            Progress is automatic
          </h3>
          <p class="mt-1 text-[11px] leading-relaxed text-parchment-faint">
            Every relevant action counts — even while you are offline.
          </p>
        </div>
      </div>
      <div class="flex gap-3">
        <Coins class="mt-0.5 h-4 w-4 shrink-0 text-ember-300" />
        <div>
          <h3 class="text-xs font-semibold text-parchment">
            Claim for gold and XP
          </h3>
          <p class="mt-1 text-[11px] leading-relaxed text-parchment-faint">
            Rewards go straight into your purse and the matching skill.
          </p>
        </div>
      </div>
      <div class="flex gap-3">
        <RefreshCw class="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
        <div>
          <h3 class="text-xs font-semibold text-parchment">
            Reroll the awkward ones
          </h3>
          <p class="mt-1 text-[11px] leading-relaxed text-parchment-faint">
            Pay 25 gold to replace a contract you would rather not do.
          </p>
        </div>
      </div>
    </section>

    <p class="flex items-center justify-center gap-1.5 text-center text-[10px] text-parchment-faint">
      <Trophy class="h-3 w-3" />
      {{ bountyStore.completed }} contracts completed so far
    </p>
  </div>
</template>
