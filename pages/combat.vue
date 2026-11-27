<script setup lang="ts">
import { computed } from 'vue'
import { Coins, Heart, Shield, Skull, Swords, Utensils, Zap } from 'lucide-vue-next'
import { formatNumber, getItemByName, hitChance as hitChanceOf, maxHit as maxHitOf } from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useCombatStore } from '~/composable/useCombat'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import AbilityBar from '~/components/game/AbilityBar.vue'
import EquipmentPanel from '~/components/game/EquipmentPanel.vue'
import XpBar from '~/components/game/XpBar.vue'

const combatStore = useCombatStore()
const playerStore = usePlayerStore()
const inventoryStore = useInventoryStore()
const bountyStore = useBountyStore()

const playerFloaters = computed(() => combatStore.floaters.filter(floater => floater.side === 'player'))
const monsterFloaters = computed(() => combatStore.floaters.filter(floater => floater.side === 'monster'))
const foodCount = computed(() => inventoryStore.foodItems.reduce((total, item) => total + (item.quantity ?? 0), 0))
const maxHit = computed(() => maxHitOf(playerStore.stats.attack, playerStore.stats.strength))
const hitChance = computed(() => hitChanceOf(playerStore.stats.attack, combatStore.selectedMonster.defense))
const dps = computed(() => ((maxHit.value * hitChance.value) / 1.5) * (1 + playerStore.critChance * 0.8))
const monsterBounty = computed(() =>
  bountyStore.active.find(bounty => bounty.kind === 'kill' && bounty.targetId === combatStore.selectedMonsterId) ?? null,
)
const monsterBountyProgress = computed(() =>
  monsterBounty.value ? Math.min(100, (monsterBounty.value.progress / monsterBounty.value.required) * 100) : 0,
)

const logClasses: Record<string, string> = {
  player: 'text-moss-300',
  monster: 'text-rose-300',
  loot: 'text-amber-300',
  level: 'text-ember-300',
  death: 'text-blood-400',
  system: 'text-parchment-faint',
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function floaterOffset(id: number): string {
  return `${((id % 5) - 2) * 16}px`
}
</script>

<template>
  <div class="space-y-5">
    <!-- monster picker -->
    <section class="space-y-3">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 class="heading text-lg font-semibold">
            Choose your prey
          </h1>
          <p class="mt-0.5 text-[11px] text-parchment-faint">
            Higher level monsters hit harder and pay better.
          </p>
        </div>
        <div class="flex items-center gap-2 text-[10px] text-parchment-faint">
          <span class="chip !px-2 !py-0.5 !text-[10px]">
            <Heart class="h-3 w-3 text-rose-400" />
            {{ playerStore.currentHealth }}/{{ playerStore.maxHealth }}
          </span>
          <span class="chip !px-2 !py-0.5 !text-[10px]">
            <Utensils class="h-3 w-3 text-emerald-400" />
            {{ foodCount }} food
          </span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        <button
          v-for="monster in combatStore.sortedMonsters"
          :key="monster.id"
          class="group flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all"
          :class="combatStore.selectedMonsterId === monster.id
            ? 'border-ember-400/40 bg-ember-400/10 text-parchment shadow-ember'
            : 'border-white/[0.07] bg-white/[0.02] text-parchment-muted hover:border-white/15 hover:bg-white/[0.05]'"
          @click="combatStore.selectMonster(monster.id)"
        >
          <span class="text-xl">{{ monster.icon }}</span>
          <span>
            <span class="block text-xs font-semibold">{{ monster.name }}</span>
            <span class="block text-[10px] text-parchment-faint">Lv {{ monster.level }} · {{ monster.health }} HP</span>
          </span>
        </button>
      </div>
    </section>

    <!-- arena -->
    <section class="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
      <!-- player -->
      <div class="panel relative h-full overflow-hidden p-5">
        <div class="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-moss-500/10 blur-2xl" />
        <div
          v-if="combatStore.playerHitKey"
          :key="combatStore.playerHitKey"
          class="hit-flash pointer-events-none absolute inset-0 bg-rose-500/25"
        />
        <div class="relative flex items-center justify-between">
          <div>
            <p class="stat-label">
              Adventurer
            </p>
            <h2 class="heading mt-1 text-lg font-semibold">
              You
            </h2>
          </div>
          <span class="chip !py-1">Combat Lv {{ playerStore.combatLevel }}</span>
        </div>

        <div class="relative mt-4 flex justify-center">
          <div
            class="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-moss-500/20 to-black/20 text-5xl transition-shadow"
            :class="{
              'ring-2 ring-sky-400/60 shadow-[0_0_34px_rgba(56,189,248,0.35)]': combatStore.guardActive,
              'ring-2 ring-ember-400/70 shadow-[0_0_34px_rgba(230,178,118,0.4)]': combatStore.heavyReady && !combatStore.guardActive,
            }"
          >
            🧙
            <span
              v-for="floater in playerFloaters"
              :key="floater.id"
              class="pointer-events-none absolute top-0 animate-float-up whitespace-nowrap text-lg font-black drop-shadow-lg"
              :class="floater.kind === 'heal' ? 'text-emerald-300' : floater.kind === 'miss' ? 'text-parchment-faint' : 'text-rose-400'"
              :style="{ left: `calc(50% + ${floaterOffset(floater.id)})` }"
            >
              {{ floater.value }}
            </span>
          </div>
        </div>

        <div class="mt-4 space-y-1.5">
          <div class="flex items-end justify-between">
            <span class="stat-label">Health</span>
            <span class="text-xs font-semibold tabular-nums text-rose-300">
              {{ playerStore.currentHealth }} <span class="text-parchment-faint">/ {{ playerStore.maxHealth }}</span>
            </span>
          </div>
          <XpBar
            :value="playerStore.healthPercentage"
            color="red"
            size="md"
          />
          <div class="flex items-center justify-between text-[10px] text-parchment-faint">
            <span>Next strike</span>
            <span class="tabular-nums">{{ Math.round(combatStore.playerAttackProgress) }}%</span>
          </div>
          <XpBar
            :value="combatStore.playerAttackProgress"
            color="ember"
            size="xs"
            :track="false"
          />
        </div>

        <div class="mt-4 grid grid-cols-3 gap-2">
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Swords class="mx-auto h-3 w-3 text-red-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ playerStore.stats.attack }}
            </div>
            <div class="stat-label">
              atk
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Zap class="mx-auto h-3 w-3 text-orange-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ playerStore.stats.strength }}
            </div>
            <div class="stat-label">
              str
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Shield class="mx-auto h-3 w-3 text-blue-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ playerStore.stats.defense }}
            </div>
            <div class="stat-label">
              def
            </div>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <div class="stat-label">
              Max hit
            </div>
            <div class="mt-0.5 text-xs font-semibold tabular-nums text-ember-300">
              {{ maxHit }}
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <div class="stat-label">
              Accuracy
            </div>
            <div class="mt-0.5 text-xs font-semibold tabular-nums text-moss-300">
              {{ Math.round(hitChance * 100) }}%
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <div class="stat-label">
              Est. dps
            </div>
            <div class="mt-0.5 text-xs font-semibold tabular-nums text-sky-300">
              {{ dps.toFixed(1) }}
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <div class="stat-label">
              Crit
            </div>
            <div class="mt-0.5 text-xs font-semibold tabular-nums text-amber-300">
              {{ Math.round(playerStore.critChance * 100) }}%
            </div>
          </div>
        </div>

        <div class="mt-4">
          <div class="stat-label mb-1.5">
            Attack style
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="style in combatStore.attackStyles"
              :key="style.name"
              class="rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition-colors"
              :class="combatStore.attackStyle === style.name
                ? 'border-ember-400/40 bg-ember-400/10 text-ember-300'
                : 'border-white/[0.07] bg-black/20 text-parchment-muted hover:border-white/15'"
              :title="style.description"
              @click="combatStore.setAttackStyle(style.name)"
            >
              <span class="mr-1">{{ style.icon }}</span>{{ style.label }}
            </button>
          </div>
        </div>

        <AbilityBar class="mt-4" />
      </div>

      <!-- center controls -->
      <div class="flex flex-col items-center justify-center gap-3 px-2 py-4">
        <div class="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-black/30">
          <Swords class="h-6 w-6 text-ember-300" />
          <span class="absolute inset-0 animate-pulse-soft rounded-full bg-ember-400/10 blur-lg" />
        </div>

        <button
          v-if="playerStore.isDead"
          class="btn-danger w-full !py-2.5"
          @click="combatStore.respawn()"
        >
          <Heart class="h-4 w-4" />
          Respawn
        </button>
        <button
          v-else-if="!combatStore.isActive"
          class="btn-primary w-full !py-2.5"
          :disabled="combatStore.isRespawning"
          @click="combatStore.start()"
        >
          <Swords class="h-4 w-4" />
          Fight!
        </button>
        <button
          v-else
          class="btn-ghost w-full !py-2.5"
          @click="combatStore.stop()"
        >
          Run away
        </button>

        <div class="text-center text-[10px] leading-relaxed text-parchment-faint">
          <span
            v-if="combatStore.isActive"
            class="inline-flex items-center gap-1 text-ember-300"
          >
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-ember-400" />
            Battle in progress
          </span>
          <span v-else-if="playerStore.isDead">You have fallen.</span>
          <span v-else>Ready when you are.</span>
        </div>

        <button
          class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] transition-colors"
          :class="combatStore.autoEat
            ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
            : 'border-white/10 bg-black/20 text-parchment-faint hover:text-parchment'"
          @click="combatStore.setAutoEat(!combatStore.autoEat)"
        >
          <Utensils class="h-3 w-3" />
          Auto-eat {{ combatStore.autoEat ? 'on' : 'off' }}
        </button>
      </div>

      <!-- monster -->
      <div class="panel relative h-full overflow-hidden p-5">
        <div class="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-blood-500/10 blur-2xl" />
        <div
          v-if="combatStore.monsterHitKey"
          :key="combatStore.monsterHitKey"
          class="hit-flash pointer-events-none absolute inset-0"
          :class="combatStore.monsterHitCrit ? 'bg-amber-300/30' : 'bg-white/15'"
        />
        <div class="relative flex items-center justify-between">
          <div>
            <p class="stat-label">
              Enemy
            </p>
            <h2 class="heading mt-1 text-lg font-semibold">
              {{ combatStore.selectedMonster.name }}
            </h2>
          </div>
          <span class="chip !py-1">Lv {{ combatStore.selectedMonster.level }}</span>
        </div>

        <div class="relative mt-4 flex justify-center">
          <div class="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-blood-500/20 to-black/20 text-5xl">
            {{ combatStore.selectedMonster.icon }}
            <span
              v-for="floater in monsterFloaters"
              :key="floater.id"
              class="pointer-events-none absolute top-0 animate-float-up whitespace-nowrap text-lg font-black drop-shadow-lg"
              :class="floater.kind === 'crit' ? 'text-amber-300 text-xl' : floater.kind === 'miss' ? 'text-parchment-faint' : 'text-ember-300'"
              :style="{ left: `calc(50% + ${floaterOffset(floater.id)})` }"
            >
              {{ floater.value }}
            </span>

            <div
              v-if="combatStore.isRespawning"
              class="absolute inset-0 flex items-center justify-center rounded-full bg-ink-950/70 text-[10px] font-semibold uppercase tracking-wider text-parchment-muted"
            >
              Respawn…
            </div>
          </div>
        </div>

        <div class="mt-4 space-y-1.5">
          <div class="flex items-end justify-between">
            <span class="stat-label">Health</span>
            <span class="text-xs font-semibold tabular-nums text-rose-300">
              {{ combatStore.monsterHp }} <span class="text-parchment-faint">/ {{ combatStore.selectedMonster.health }}</span>
            </span>
          </div>
          <XpBar
            :value="combatStore.monsterHealthPercentage"
            color="red"
            size="md"
          />
          <div class="flex items-center justify-between text-[10px] text-parchment-faint">
            <span>Enemy strike</span>
            <span class="tabular-nums">{{ Math.round(combatStore.monsterAttackProgress) }}%</span>
          </div>
          <XpBar
            :value="combatStore.monsterAttackProgress"
            color="orange"
            size="xs"
            :track="false"
          />
        </div>

        <div class="mt-4 grid grid-cols-3 gap-2">
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Swords class="mx-auto h-3 w-3 text-red-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ combatStore.selectedMonster.attack }}
            </div>
            <div class="stat-label">
              atk
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Zap class="mx-auto h-3 w-3 text-orange-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ combatStore.selectedMonster.strength }}
            </div>
            <div class="stat-label">
              str
            </div>
          </div>
          <div class="rounded-lg border border-white/[0.06] bg-black/25 p-2 text-center">
            <Shield class="mx-auto h-3 w-3 text-blue-400" />
            <div class="mt-1 text-xs font-semibold tabular-nums">
              {{ combatStore.selectedMonster.defense }}
            </div>
            <div class="stat-label">
              def
            </div>
          </div>
        </div>

        <div class="mt-4">
          <div class="stat-label mb-1.5">
            Drops
          </div>
          <div class="space-y-1">
            <div
              v-for="drop in combatStore.selectedMonster.drops"
              :key="drop.name"
              class="flex items-center gap-2 rounded-md bg-black/15 px-1.5 py-1 text-[10px]"
            >
              <span class="text-sm leading-none">{{ getItemByName(drop.name)?.icon }}</span>
              <span class="flex-1 truncate text-parchment-muted">{{ drop.name }}</span>
              <span class="shrink-0 tabular-nums text-parchment-faint">{{ drop.chance }}%</span>
            </div>
          </div>
        </div>

        <div
          v-if="monsterBounty"
          class="mt-4"
        >
          <div class="stat-label mb-1.5">
            Active contract
          </div>
          <div class="rounded-lg border border-ember-400/20 bg-ember-400/[0.06] p-2">
            <div class="flex items-baseline justify-between gap-2 text-[10px]">
              <span class="truncate text-parchment-muted">Slay {{ monsterBounty.required }}× {{ monsterBounty.targetName }}</span>
              <span class="shrink-0 tabular-nums text-ember-300">{{ monsterBounty.progress }}/{{ monsterBounty.required }}</span>
            </div>
            <div class="mt-1.5">
              <XpBar
                :value="monsterBountyProgress"
                color="ember"
                size="xs"
              />
            </div>
            <div class="mt-1 text-[9px] text-ember-300/80">
              +{{ monsterBounty.rewardGold }} gold · +{{ monsterBounty.rewardXp }} XP
            </div>
          </div>
        </div>

        <div class="mt-auto pt-4">
          <div class="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2 text-[10px]">
            <span class="inline-flex items-center gap-1 text-parchment-faint">
              <Skull class="h-3 w-3" /> {{ combatStore.kills }} kills
            </span>
            <span class="inline-flex items-center gap-1 font-semibold text-ember-300">
              <Coins class="h-3 w-3" /> +{{ formatNumber(combatStore.goldEarned) }}
              <span class="text-[9px] font-normal text-parchment-faint">×{{ playerStore.goldMultiplier.toFixed(2) }}</span>
            </span>
          </div>
        </div>
      </div>
    </section>

    <EquipmentPanel />

    <!-- loot + log -->
    <section class="grid gap-4 lg:grid-cols-2">
      <div class="panel flex flex-col p-4">
        <div class="flex items-center justify-between">
          <h2 class="heading text-sm font-semibold">
            Loot
          </h2>
          <span class="text-[10px] text-parchment-faint">{{ combatStore.loot.length }} stacks</span>
        </div>
        <div class="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1">
          <div
            v-for="entry in combatStore.loot"
            :key="entry.itemId"
            class="flex items-center gap-2.5 rounded-lg border border-white/[0.05] bg-black/20 px-2.5 py-1.5"
          >
            <span class="text-lg">{{ entry.icon }}</span>
            <span
              class="flex-1 truncate text-xs"
              :class="entry.rare ? 'text-amber-300' : 'text-parchment-muted'"
            >
              {{ entry.name }}
            </span>
            <span class="text-[10px] font-semibold tabular-nums text-parchment-faint">×{{ entry.count }}</span>
          </div>
          <div
            v-if="combatStore.loot.length === 0"
            class="py-8 text-center text-[11px] text-parchment-faint"
          >
            No spoils yet. Slay something.
          </div>
        </div>
      </div>

      <div class="panel flex flex-col p-4">
        <div class="flex items-center justify-between">
          <h2 class="heading text-sm font-semibold">
            Combat log
          </h2>
          <span
            v-if="combatStore.isActive"
            class="inline-flex items-center gap-1 text-[10px] text-ember-300"
          >
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-ember-400" /> live
          </span>
        </div>
        <div class="mt-3 max-h-52 space-y-1 overflow-y-auto pr-1 font-mono text-[10px] leading-relaxed">
          <div
            v-for="entry in combatStore.recentLog"
            :key="entry.id"
            class="flex gap-2"
          >
            <span class="shrink-0 text-parchment-faint/60">{{ formatTime(entry.timestamp) }}</span>
            <span :class="logClasses[entry.type] ?? 'text-parchment-muted'">{{ entry.message }}</span>
          </div>
          <div
            v-if="combatStore.recentLog.length === 0"
            class="py-8 text-center font-sans text-[11px] text-parchment-faint"
          >
            The fight has not begun.
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
