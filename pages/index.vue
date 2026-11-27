<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, Backpack, Coins, Flame, Skull, Sparkles, Swords, TreePine } from 'lucide-vue-next'
import { RESOURCES, formatNumber, getItemById, levelProgress } from '~/lib/game'
import { useCombatStore } from '~/composable/useCombat'
import { useGatherStore } from '~/composable/useGather'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import SkillCard from '~/components/game/SkillCard.vue'
import XpBar from '~/components/game/XpBar.vue'

const skillStore = useSkillStore()
const playerStore = usePlayerStore()
const gatherStore = useGatherStore()
const inventoryStore = useInventoryStore()
const combatStore = useCombatStore()

const overallProgress = computed(() =>
  (skillStore.totalLevel / skillStore.maxTotalLevel) * 100,
)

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

const stats = computed(() => [
  { label: 'Total level', value: formatNumber(skillStore.totalLevel), icon: Sparkles, tone: 'text-moss-300' },
  { label: 'Gold', value: formatNumber(playerStore.gold), icon: Coins, tone: 'text-ember-300' },
  { label: 'Slain', value: formatNumber(playerStore.kills), icon: Skull, tone: 'text-rose-300' },
  { label: 'Maxed', value: `${skillStore.maxedSkills}/9`, icon: Flame, tone: 'text-amber-300' },
])
</script>

<template>
  <div class="space-y-8">
    <!-- hero -->
    <section class="panel relative overflow-hidden p-6 sm:p-8">
      <div class="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-ember-500/15 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-32 right-0 h-72 w-72 rounded-full bg-moss-500/10 blur-3xl" />

      <div class="relative grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-[0.32em] text-ember-400/80">
            Emberfall · an idle saga
          </p>
          <h1 class="heading mt-3 text-3xl leading-tight sm:text-4xl">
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
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div
            v-for="stat in stats"
            :key="stat.label"
            class="rounded-xl border border-white/[0.07] bg-black/25 p-3"
          >
            <component
              :is="stat.icon"
              class="h-4 w-4"
              :class="stat.tone"
            />
            <div class="heading mt-3 text-xl font-semibold tabular-nums">
              {{ stat.value }}
            </div>
            <div class="stat-label mt-0.5">
              {{ stat.label }}
            </div>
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
    <section class="grid gap-4 lg:grid-cols-2">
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

      <!-- inventory -->
      <NuxtLink
        to="/inventory"
        class="group panel relative overflow-hidden p-5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.055]"
      >
        <div class="relative flex items-center justify-between">
          <h2 class="heading text-sm font-semibold">
            Your bag
          </h2>
          <span class="chip !px-2 !py-0.5 !text-[10px]">
            <Backpack class="h-3 w-3" />
            {{ formatNumber(inventoryStore.totalItems) }} items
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
            Your bag is empty. Go gather something.
          </div>
          <div class="ml-auto flex items-center gap-1 text-[11px] text-parchment-muted transition-colors group-hover:text-ember-300">
            Open
            <ArrowRight class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </div>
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
