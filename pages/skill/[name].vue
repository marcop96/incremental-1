<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Coins, Sparkles, Swords, Timer, TrendingUp } from 'lucide-vue-next'
import {
  RESOURCES,
  SKILL_META,
  formatDuration,
  formatNumber,
  getItemById,
  levelProgress,
  xpForLevel,
  xpToNextLevel,
} from '~/lib/game'
import { useCampStore } from '~/composable/useCamp'
import { useGatherStore } from '~/composable/useGather'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import ResourceCard from '~/components/game/ResourceCard.vue'
import XpBar from '~/components/game/XpBar.vue'

const route = useRoute()
const skillStore = useSkillStore()
const gatherStore = useGatherStore()
const playerStore = usePlayerStore()
const campStore = useCampStore()

const skillName = computed(() => String(route.params.name ?? '').toLowerCase())
const skill = computed(() => skillStore.byName(skillName.value))
const meta = computed(() => (skill.value ? SKILL_META[skill.value.name] : null))
const isCombat = computed(() => Boolean(skill.value?.isCombat))

const resources = computed(() => {
  if (!skill.value) return []
  return RESOURCES
    .filter(resource => resource.skillName === skill.value!.name)
    .sort((a, b) => a.requiredLevel - b.requiredLevel)
})

const activeResource = computed(() =>
  gatherStore.activeResource?.skillName === skill.value?.name ? gatherStore.activeResource : null,
)
const activeItem = computed(() => (activeResource.value ? getItemById(activeResource.value.outputItemId) : null))
const activeInput = computed(() => (activeResource.value?.inputItemId ? getItemById(activeResource.value.inputItemId) : null))

const xpAtLevel = computed(() => (skill.value ? xpForLevel(skill.value.level) : 0))
const xpThisLevel = computed(() => (skill.value ? skill.value.xp - xpAtLevel.value : 0))
const toNext = computed(() => (skill.value ? xpToNextLevel(skill.value) : 0))
const xpSpan = computed(() => {
  if (!skill.value) return 0
  return xpForLevel(skill.value.level + 1) - xpAtLevel.value
})

const unlocked = computed(() => resources.value.filter(resource => (skill.value?.level ?? 1) >= resource.requiredLevel))
const nextLocked = computed(() => resources.value.find(resource => (skill.value?.level ?? 1) < resource.requiredLevel) ?? null)
const bestXpPerHour = computed(() => {
  return unlocked.value.reduce((best, resource) => {
    const rate = (3600 / Math.max(0.1, resource.timeToGather / campStore.bonuses.gatherSpeed)) * resource.experienceGiven
    return Math.max(best, rate)
  }, 0)
})

const activeRate = computed(() => {
  if (!activeResource.value) return 0
  return (3600 / Math.max(0.1, activeResource.value.timeToGather / campStore.bonuses.gatherSpeed)) * activeResource.value.experienceGiven
})

const ringRadius = 30
const ringCircumference = 2 * Math.PI * ringRadius
const ringOffset = computed(() => ringCircumference * (1 - levelProgress(skill.value ?? { level: 1, xp: 0 }) / 100))

const themes: Record<string, string> = {
  woodcutting: 'from-emerald-500/[0.09]',
  fishing: 'from-sky-500/[0.09]',
  mining: 'from-amber-500/[0.09]',
  firemaking: 'from-orange-500/[0.09]',
  cooking: 'from-rose-500/[0.09]',
  attack: 'from-red-500/[0.09]',
  strength: 'from-orange-500/[0.09]',
  defense: 'from-blue-500/[0.09]',
  hitpoints: 'from-rose-500/[0.09]',
}

const theme = computed(() => themes[skill.value?.name ?? ''] ?? 'from-white/[0.03]')

watch(skill, (current) => {
  if (!current) return
  if (gatherStore.activeResource && gatherStore.activeResource.skillName !== current.name) {
    gatherStore.stopGathering()
  }
  skillStore.setActiveSkill(current)
}, { immediate: true })
</script>

<template>
  <div
    v-if="skill"
    class="space-y-6"
  >
    <NuxtLink
      to="/"
      class="inline-flex items-center gap-1.5 text-[11px] text-parchment-faint transition-colors hover:text-parchment"
    >
      <ArrowLeft class="h-3 w-3" />
      Overview
    </NuxtLink>

    <!-- header -->
    <section
      class="panel relative overflow-hidden bg-gradient-to-br p-5 sm:p-6"
      :class="theme"
    >
      <div class="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-ember-500/10 blur-3xl" />
      <span class="pointer-events-none absolute -bottom-8 right-2 text-8xl opacity-[0.045]">
        {{ skill.icon }}
      </span>
      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-start">
        <div class="relative h-20 w-20 shrink-0">
          <svg
            class="absolute inset-0 h-full w-full -rotate-90"
            viewBox="0 0 72 72"
          >
            <circle
              cx="36"
              cy="36"
              :r="ringRadius"
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              stroke-width="3"
            />
            <circle
              cx="36"
              cy="36"
              :r="ringRadius"
              fill="none"
              class="stroke-moss-400"
              stroke-width="3"
              stroke-linecap="round"
              :stroke-dasharray="ringCircumference"
              :stroke-dashoffset="ringOffset"
            />
          </svg>
          <div class="absolute inset-2 flex items-center justify-center rounded-full bg-black/40 text-4xl ring-1 ring-white/[0.06]">
            {{ skill.icon }}
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 class="heading text-2xl font-semibold capitalize">
              {{ skill.name }}
            </h1>
            <span class="rounded-md border border-ember-400/25 bg-ember-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ember-300">
              Level {{ skill.level }}
            </span>
            <span
              v-if="!isCombat && campStore.levelOf('tools') > 0"
              class="chip !px-2 !py-0.5 !text-[10px] text-emerald-300"
            >
              ⚡ Speed ×{{ campStore.bonuses.gatherSpeed.toFixed(2) }}
            </span>
            <span
              v-if="!isCombat && campStore.levelOf('lucky') > 0"
              class="chip !px-2 !py-0.5 !text-[10px] text-moss-300"
            >
              🍀 Double +{{ Math.round(campStore.bonuses.doubleDrop * 100) }}%
            </span>
          </div>
          <p class="mt-1 text-xs leading-relaxed text-parchment-muted">
            {{ meta?.description }}
          </p>

          <div class="mt-4 space-y-1.5">
            <XpBar
              :value="levelProgress(skill)"
              color="moss"
              size="md"
              sheen
            />
            <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-parchment-faint">
              <span>
                <span class="text-parchment-muted">{{ formatNumber(xpThisLevel) }}</span> /
                {{ formatNumber(xpSpan) }} XP this level
              </span>
              <span>{{ skill.level >= 99 ? 'Maximum level' : `${formatNumber(toNext)} XP to level ${skill.level + 1}` }}</span>
            </div>
          </div>
        </div>

        <div class="grid shrink-0 grid-cols-2 gap-2 sm:w-56">
          <div class="rounded-xl border border-white/[0.07] bg-black/25 p-2.5 text-center">
            <TrendingUp class="mx-auto h-3.5 w-3.5 text-moss-400" />
            <div class="mt-1 text-sm font-semibold tabular-nums text-parchment">
              {{ formatNumber(bestXpPerHour) }}
            </div>
            <div class="stat-label">
              xp/hr
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 p-2.5 text-center">
            <Timer class="mx-auto h-3.5 w-3.5 text-ember-400" />
            <div class="mt-1 text-sm font-semibold tabular-nums text-parchment">
              {{ formatNumber(gatherStore.totalActions) }}
            </div>
            <div class="stat-label">
              actions
            </div>
          </div>
          <div class="col-span-2 flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2 text-[10px]">
            <span class="inline-flex items-center gap-1 text-parchment-faint">
              <Coins class="h-3 w-3 text-ember-400" /> gold
            </span>
            <span class="font-semibold tabular-nums text-ember-300">{{ formatNumber(playerStore.gold) }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- combat skill -->
    <section
      v-if="isCombat"
      class="panel p-5 sm:p-6"
    >
      <div class="flex items-center gap-2">
        <Swords class="h-4 w-4 text-blood-400" />
        <h2 class="heading text-sm font-semibold">
          Train in combat
        </h2>
      </div>
      <p class="mt-2 max-w-2xl text-xs leading-relaxed text-parchment-muted">
        {{ skill.name === 'hitpoints'
          ? 'Hitpoints rise with every monster you defeat and increase your maximum health by 10 per level.'
          : `This skill levels up when you fight using the ${skill.name} attack style. Select a style in the combat screen and start swinging.` }}
      </p>
      <div class="mt-4 grid gap-2 sm:grid-cols-4">
        <div class="rounded-xl border border-white/[0.07] bg-black/25 p-3">
          <div class="stat-label">
            Attack
          </div>
          <div class="heading mt-1 text-lg">
            {{ playerStore.stats.attack }}
          </div>
        </div>
        <div class="rounded-xl border border-white/[0.07] bg-black/25 p-3">
          <div class="stat-label">
            Strength
          </div>
          <div class="heading mt-1 text-lg">
            {{ playerStore.stats.strength }}
          </div>
        </div>
        <div class="rounded-xl border border-white/[0.07] bg-black/25 p-3">
          <div class="stat-label">
            Defense
          </div>
          <div class="heading mt-1 text-lg">
            {{ playerStore.stats.defense }}
          </div>
        </div>
        <div class="rounded-xl border border-white/[0.07] bg-black/25 p-3">
          <div class="stat-label">
            Health
          </div>
          <div class="heading mt-1 text-lg">
            {{ playerStore.currentHealth }}/{{ playerStore.maxHealth }}
          </div>
        </div>
      </div>
      <NuxtLink
        to="/combat"
        class="btn-primary mt-4"
      >
        <Swords class="h-4 w-4" />
        Go to combat
      </NuxtLink>
    </section>

    <template v-else>
      <!-- active action -->
      <section
        v-if="activeResource"
        class="panel relative overflow-hidden border-ember-400/30 bg-ember-400/[0.05] p-4 sm:p-5"
      >
        <div class="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-ember-400/10 blur-2xl" />
        <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <div class="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-ember-400/25 bg-black/35 text-3xl">
            {{ activeItem?.icon }}
            <span
              v-if="gatherStore.lastGain"
              :key="gatherStore.lastGain.key"
              class="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 animate-float-up whitespace-nowrap text-xs font-bold text-ember-300"
            >
              +{{ gatherStore.lastGain.amount }} {{ gatherStore.lastGain.icon }}
            </span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <h2 class="heading text-sm font-semibold">
                {{ activeResource.name }}
              </h2>
              <span class="text-[10px] tabular-nums text-parchment-faint">
                {{ (gatherStore.remainingMs / 1000).toFixed(1) }}s · {{ formatNumber(activeRate) }} XP/hr
              </span>
            </div>
            <div class="mt-2">
              <XpBar
                :value="gatherStore.progress"
                color="ember"
                size="md"
                sheen
              />
            </div>
            <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-parchment-faint">
              <span v-if="activeInput">Consuming {{ activeInput.name }}</span>
              <span v-else>Bringing in {{ activeItem?.name }}</span>
              <span>{{ gatherStore.progress.toFixed(0) }}%</span>
            </div>
          </div>

          <button
            class="btn-ghost shrink-0 !py-2 !text-xs"
            @click="gatherStore.stopGathering()"
          >
            Stop
          </button>
        </div>
      </section>

      <section
        v-else
        class="panel flex items-center gap-3 p-4 text-xs text-parchment-faint"
      >
        <Sparkles class="h-4 w-4 shrink-0 text-moss-400" />
        Choose an action below to start gathering. Progress continues while you browse other pages.
      </section>

      <!-- actions -->
      <section class="space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="heading text-lg font-semibold">
              Actions
            </h2>
            <p class="mt-1 text-[11px] text-parchment-faint">
              {{ unlocked.length }} of {{ resources.length }} unlocked
              <template v-if="nextLocked">
                · next at level {{ nextLocked.requiredLevel }}
              </template>
            </p>
          </div>
          <div
            v-if="nextLocked"
            class="w-full max-w-[220px]"
          >
            <div class="mb-1 flex justify-between text-[10px] text-parchment-faint">
              <span>Next: {{ getItemById(nextLocked.outputItemId)?.name }}</span>
              <span>{{ skill.level }}/{{ nextLocked.requiredLevel }}</span>
            </div>
            <XpBar
              :value="levelProgress(skill)"
              color="moss"
              size="xs"
            />
          </div>
        </div>

        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ResourceCard
            v-for="resource in resources"
            :key="resource.id"
            :resource="resource"
            :active="activeResource?.id === resource.id"
            :progress="activeResource?.id === resource.id ? gatherStore.progress : 0"
            @select="gatherStore.toggleGathering(resource)"
          />
        </div>
      </section>

      <p
        v-if="activeResource"
        class="text-center text-[10px] text-parchment-faint"
      >
        Action continues in the background. {{ formatDuration(activeResource.timeToGather) }} per action.
      </p>
    </template>
  </div>

  <div
    v-else
    class="panel mx-auto max-w-md p-8 text-center"
  >
    <div class="text-4xl">
      🕯️
    </div>
    <h1 class="heading mt-3 text-lg font-semibold">
      Unknown skill
    </h1>
    <p class="mt-1 text-xs text-parchment-faint">
      That path does not exist.
    </p>
    <NuxtLink
      to="/"
      class="btn-primary mt-4"
    >
      Back to overview
    </NuxtLink>
  </div>
</template>
