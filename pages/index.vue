<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRight,
  Backpack,
  Coins,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Tent,
  TreePine,
} from 'lucide-vue-next'
import { RESOURCES, formatNumber, getItemById, levelProgress } from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useCampStore } from '~/composable/useCamp'
import { useCombatStore } from '~/composable/useCombat'
import { useEquipmentStore } from '~/composable/useEquipment'
import { useGatherStore } from '~/composable/useGather'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import AmbientScene from '~/components/game/AmbientScene.vue'
import BountyCard from '~/components/game/BountyCard.vue'
import SkillCard from '~/components/game/SkillCard.vue'
import XpBar from '~/components/game/XpBar.vue'

const skillStore = useSkillStore()
const playerStore = usePlayerStore()
const gatherStore = useGatherStore()
const inventoryStore = useInventoryStore()
const combatStore = useCombatStore()
const campStore = useCampStore()
const equipmentStore = useEquipmentStore()
const bountyStore = useBountyStore()

const overallProgress = computed(() => (skillStore.totalLevel / skillStore.maxTotalLevel) * 100)

const nextUnlock = computed(() => {
  return RESOURCES
    .filter((resource) => {
      const skill = skillStore.byName(resource.skillName)
      return skill ? skill.level < resource.requiredLevel : false
    })
    .sort((a, b) => a.requiredLevel - b.requiredLevel)[0] ?? null
})

const nextUnlockMeta = computed(() => {
  if (!nextUnlock.value) return null
  const skill = skillStore.byName(nextUnlock.value.skillName)
  const item = getItemById(nextUnlock.value.outputItemId)
  return { resource: nextUnlock.value, skill, item }
})

const nextUnlockProgress = computed(() =>
  nextUnlockMeta.value?.skill ? levelProgress(nextUnlockMeta.value.skill) : 0,
)

const recentItems = computed(() =>
  [...inventoryStore.inventory]
    .sort((a, b) => (b.value * (b.quantity ?? 0)) - (a.value * (a.quantity ?? 0)))
    .slice(0, 7),
)

const activeResource = computed(() => gatherStore.activeResource)
const activeItem = computed(() => (activeResource.value ? getItemById(activeResource.value.outputItemId) : null))

const nextUpgrade = computed(() =>
  campStore.definitions
    .filter(def => !campStore.isMaxed(def.id))
    .sort((a, b) => campStore.costOf(a.id) - campStore.costOf(b.id))[0] ?? null,
)

const stats = computed(() => [
  { label: 'Total level', value: formatNumber(skillStore.totalLevel), icon: Sparkles, tone: 'text-moss-300' },
  { label: 'Gold', value: formatNumber(playerStore.gold), icon: Coins, tone: 'text-ember-300' },
  { label: 'Power', value: formatNumber(playerStore.powerScore), icon: Shield, tone: 'text-sky-300' },
  { label: 'Slain', value: formatNumber(playerStore.kills), icon: Skull, tone: 'text-rose-300' },
])
</script>

<template>
  <div class="space-y-8">
    <!-- hero -->
    <section class="panel relative overflow-hidden">
      <AmbientScene
        uid="home"
        class="absolute inset-0 h-full w-full scale-105 opacity-80"
      />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/75 to-ink-950/10" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />

      <div class="relative min-h-[360px] p-6 sm:p-8">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-[0.32em] text-ember-400/90">
            Emberfall · an idle saga
          </p>
          <h1 class="heading mt-3 text-3xl leading-tight text-glow sm:text-4xl">
            The fire is lit.
          </h1>
          <p class="mt-3 max-w-lg text-sm leading-relaxed text-parchment-muted">
            Gather, cook, and fight your way through the wilds. Your character keeps working
            while you are away — every log, every fish, every kill moves the story forward.
          </p>

          <div class="mt-6 flex flex-wrap gap-3">
            <NuxtLink
              to="/combat"
              class="btn-primary"
            >
              <Swords class="h-4 w-4" />
              Enter the wilds
            </NuxtLink>
            <NuxtLink
              :to="activeResource ? `/skill/${activeResource.skillName}` : '/skill/woodcutting'"
              class="btn-ghost"
            >
              <TreePine class="h-4 w-4" />
              {{ activeResource ? 'Back to gathering' : 'Chop a log' }}
            </NuxtLink>
            <NuxtLink
              to="/bounties"
              class="btn-ghost"
            >
              <ScrollText class="h-4 w-4" />
              Bounties
              <span
                v-if="bountyStore.readyCount"
                class="rounded-full bg-ember-400 px-1.5 text-[9px] font-bold text-ink-950"
              >
                {{ bountyStore.readyCount }}
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- stat strip -->
    <section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="panel flex items-center gap-3 p-3.5"
      >
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-black/30">
          <component
            :is="stat.icon"
            class="h-4 w-4"
            :class="stat.tone"
          />
        </div>
        <div class="min-w-0">
          <div class="heading text-lg font-semibold leading-none tabular-nums">
            {{ stat.value }}
          </div>
          <div class="stat-label mt-1">
            {{ stat.label }}
          </div>
        </div>
      </div>
    </section>

    <!-- active gathering -->
    <section
      v-if="activeResource"
      class="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5"
    >
      <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-ember-400/25 bg-ember-400/10 text-2xl">
        {{ activeItem?.icon }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-baseline justify-between gap-3">
          <p class="text-xs font-semibold text-parchment">
            Gathering <span class="text-ember-300">{{ activeResource.name }}</span>
          </p>
          <span class="shrink-0 text-[10px] tabular-nums text-parchment-faint">
            {{ (gatherStore.remainingMs / 1000).toFixed(1) }}s left
          </span>
        </div>
        <div class="mt-2">
          <XpBar
            :value="gatherStore.progress"
            color="ember"
            size="sm"
            sheen
          />
        </div>
        <p class="mt-1.5 text-[10px] text-parchment-faint">
          {{ formatNumber(gatherStore.xpPerHour) }} XP/hr · {{ formatNumber(gatherStore.actionsPerHour) }} actions/hr
        </p>
      </div>
      <button
        class="btn-ghost shrink-0 !py-1.5 !text-xs"
        @click="gatherStore.stopGathering()"
      >
        Stop
      </button>
    </section>

    <!-- bounties -->
    <section class="space-y-3">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <ScrollText class="h-4 w-4 text-ember-300" />
            <h2 class="heading text-xl font-semibold">
              Bounty board
            </h2>
            <span
              v-if="bountyStore.readyCount"
              class="rounded-full bg-ember-400 px-1.5 py-0.5 text-[9px] font-bold text-ink-950"
            >
              {{ bountyStore.readyCount }} ready
            </span>
          </div>
          <p class="mt-1 text-xs text-parchment-faint">
            Small goals with real rewards. Claim one to draw a fresh contract.
          </p>
        </div>
        <NuxtLink
          to="/bounties"
          class="inline-flex items-center gap-1 text-[11px] text-parchment-muted transition-colors hover:text-ember-300"
        >
          All contracts
          <ArrowRight class="h-3 w-3" />
        </NuxtLink>
      </div>

      <div
        v-if="bountyStore.active.length"
        class="grid gap-3 md:grid-cols-3"
      >
        <BountyCard
          v-for="bounty in bountyStore.active"
          :key="bounty.id"
          :bounty="bounty"
          compact
        />
      </div>
      <div
        v-else
        class="panel p-6 text-center text-xs text-parchment-faint"
      >
        The board is being written…
      </div>
    </section>

    <!-- skills -->
    <section class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="heading text-xl font-semibold">
            Skills
          </h2>
          <p class="mt-1 text-xs text-parchment-faint">
            Nine paths to mastery. Pick one and watch the numbers climb.
          </p>
        </div>
        <div class="min-w-[180px]">
          <div class="mb-1 flex justify-between text-[10px] text-parchment-faint">
            <span>Completion</span>
            <span class="tabular-nums">{{ overallProgress.toFixed(1) }}%</span>
          </div>
          <XpBar
            :value="overallProgress"
            color="moss"
            size="xs"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SkillCard
          v-for="skill in skillStore.skills"
          :key="skill.id"
          :skill="skill"
        />
      </div>
    </section>

    <!-- teasers -->
    <section class="grid gap-4 lg:grid-cols-3">
      <!-- combat -->
      <NuxtLink
        to="/combat"
        class="group panel relative overflow-hidden p-5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.055]"
      >
        <div class="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blood-500/10 blur-2xl" />
        <div class="relative flex items-center gap-3">
          <h2 class="heading text-sm font-semibold">
            Next battle
          </h2>
          <span class="chip !px-2 !py-0.5 !text-[10px]">Recommended Lv {{ combatStore.selectedMonster.level }}</span>
        </div>
        <div class="relative mt-4 flex items-center gap-4">
          <div class="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-4xl">
            {{ combatStore.selectedMonster.icon }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="heading text-lg font-semibold">
              {{ combatStore.selectedMonster.name }}
            </div>
            <div class="mt-1 flex items-center gap-3 text-[11px] text-parchment-faint">
              <span>{{ combatStore.selectedMonster.health }} HP</span>
              <span>{{ combatStore.selectedMonster.xp }} XP</span>
              <span class="inline-flex items-center gap-1 text-ember-300">
                <Coins class="h-3 w-3" />{{ combatStore.selectedMonster.gold }}
              </span>
            </div>
            <div class="mt-2 flex items-center gap-1 text-[11px] text-parchment-muted transition-colors group-hover:text-ember-300">
              Fight now
              <ArrowRight class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          </div>
        </div>
      </NuxtLink>

      <!-- camp -->
      <NuxtLink
        to="/camp"
        class="group panel relative overflow-hidden p-5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.055]"
      >
        <div class="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-ember-500/10 blur-2xl" />
        <div class="relative flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Tent class="h-4 w-4 text-ember-300" />
            <h2 class="heading text-sm font-semibold">
              Base camp
            </h2>
          </div>
          <span class="chip !px-2 !py-0.5 !text-[10px]">{{ campStore.totalLevels }} upgrades</span>
        </div>
        <div
          v-if="nextUpgrade"
          class="relative mt-4 flex items-center gap-3"
        >
          <div class="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-black/30 text-2xl">
            {{ nextUpgrade.icon }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-semibold text-parchment">
              {{ nextUpgrade.name }}
            </div>
            <div class="mt-0.5 text-[10px] text-parchment-faint">
              {{ nextUpgrade.effect(campStore.levelOf(nextUpgrade.id) + 1) }}
            </div>
            <div class="mt-1 inline-flex items-center gap-1 text-[10px] text-ember-300">
              <Coins class="h-3 w-3" />{{ formatNumber(campStore.costOf(nextUpgrade.id)) }}
            </div>
          </div>
        </div>
        <div class="relative mt-3 flex items-center gap-1 text-[11px] text-parchment-muted transition-colors group-hover:text-ember-300">
          Open camp
          <ArrowRight class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </NuxtLink>

      <!-- inventory -->
      <NuxtLink
        to="/inventory"
        class="group panel relative overflow-hidden p-5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.055]"
      >
        <div class="relative flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Backpack class="h-4 w-4 text-moss-300" />
            <h2 class="heading text-sm font-semibold">
              Your bag
            </h2>
          </div>
          <span class="chip !px-2 !py-0.5 !text-[10px]">
            Power {{ Math.round(equipmentStore.power) }}
          </span>
        </div>
        <div class="relative mt-4 flex flex-wrap items-center gap-2">
          <div
            v-for="item in recentItems"
            :key="item.id"
            class="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.07] bg-black/30 text-xl transition-transform group-hover:scale-105"
            :title="item.name"
          >
            {{ item.icon }}
          </div>
          <div
            v-if="recentItems.length === 0"
            class="text-xs text-parchment-faint"
          >
            Nothing here yet.
          </div>
        </div>
        <div class="relative mt-3 flex items-center gap-1 text-[11px] text-parchment-muted transition-colors group-hover:text-ember-300">
          Open bag
          <ArrowRight class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </NuxtLink>
    </section>

    <!-- next unlock -->
    <section
      v-if="nextUnlockMeta"
      class="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-black/25 text-xl">
          {{ nextUnlockMeta.item?.icon }}
        </div>
        <div>
          <p class="text-[10px] uppercase tracking-[0.18em] text-parchment-faint">
            Next unlock
          </p>
          <p class="text-xs text-parchment">
            <span class="font-semibold">{{ nextUnlockMeta.item?.name }}</span>
            at {{ nextUnlockMeta.resource.skillName }} level {{ nextUnlockMeta.resource.requiredLevel }}
          </p>
        </div>
      </div>
      <div class="min-w-[140px]">
        <div class="mb-1 flex justify-between text-[10px] text-parchment-faint">
          <span>{{ nextUnlockMeta.skill?.level }}/{{ nextUnlockMeta.resource.requiredLevel }}</span>
          <span>{{ nextUnlockProgress.toFixed(0) }}%</span>
        </div>
        <XpBar
          :value="nextUnlockProgress"
          color="moss"
          size="xs"
        />
      </div>
    </section>
  </div>
</template>
