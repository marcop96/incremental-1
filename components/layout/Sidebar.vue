<script setup lang="ts">
import { computed } from 'vue'
import {
  Backpack,
  Flame,
  LayoutDashboard,
  RotateCcw,
  ScrollText,
  Swords,
  Tent,
  X,
} from 'lucide-vue-next'
import { formatNumber, levelProgress } from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useGatherStore } from '~/composable/useGather'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSaveStore } from '~/composable/useSave'
import { useSkillStore } from '~/composable/useSkills'
import type { Skill } from '~/types'
import XpBar from '~/components/game/XpBar.vue'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()
const skillStore = useSkillStore()
const gatherStore = useGatherStore()
const saveStore = useSaveStore()
const playerStore = usePlayerStore()
const bountyStore = useBountyStore()

const navItems = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, match: (path: string) => path === '/' },
  { label: 'Combat', to: '/combat', icon: Swords, match: (path: string) => path.startsWith('/combat') },
  { label: 'Inventory', to: '/inventory', icon: Backpack, match: (path: string) => path.startsWith('/inventory') },
  { label: 'Bounties', to: '/bounties', icon: ScrollText, match: (path: string) => path.startsWith('/bounties') },
  { label: 'Camp', to: '/camp', icon: Tent, match: (path: string) => path.startsWith('/camp') },
]

const groups = [
  { label: 'Gathering', skills: skillStore.gatheringSkills },
  { label: 'Artisan', skills: skillStore.artisanSkills },
  { label: 'Combat', skills: skillStore.combatSkills },
]

function isSkillRoute(name: string): boolean {
  return route.path === `/skill/${name}`
}

function onSkillClick(skill: Skill): void {
  if (gatherStore.activeResource && gatherStore.activeResource.skillName !== skill.name) {
    gatherStore.stopGathering()
  }
  skillStore.setActiveSkill(skill)
  emit('close')
}

const saveLabel = computed(() => {
  if (saveStore.saveStatus === 'saving') return 'Saving…'
  if (saveStore.saveStatus === 'saved') return 'Saved'
  return 'Autosaves'
})

function reset(): void {
  if (window.confirm('Erase all progress and start over?')) saveStore.resetGame()
}
</script>

<template>
  <aside
    class="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/[0.07] bg-ink-900/95 backdrop-blur-xl transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0"
    :class="open ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- brand -->
    <div class="flex items-center gap-3 border-b border-white/[0.07] px-5 py-5">
      <div class="relative flex h-10 w-10 items-center justify-center rounded-xl border border-ember-400/30 bg-gradient-to-br from-ember-400/25 to-ember-600/10 shadow-ember">
        <Flame class="h-5 w-5 text-ember-300" />
        <span class="absolute inset-0 animate-pulse-soft rounded-xl bg-ember-400/10 blur-md" />
      </div>
      <div class="min-w-0">
        <h1 class="heading text-lg font-bold leading-none tracking-[0.18em] text-ember-300 text-glow">
          EMBERFALL
        </h1>
        <p class="mt-1 text-[10px] uppercase tracking-[0.28em] text-parchment-faint">
          an idle saga
        </p>
      </div>
      <button
        class="ml-auto rounded-lg p-1.5 text-parchment-faint hover:bg-white/5 hover:text-parchment lg:hidden"
        @click="emit('close')"
      >
        <X class="h-4 w-4" />
      </button>
    </div>

    <!-- player summary -->
    <div class="mx-4 mt-4 rounded-xl border border-white/[0.07] bg-black/25 p-3">
      <div class="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-parchment-faint">
        <span>Adventurer</span>
        <span>Lv {{ playerStore.combatLevel }}</span>
      </div>
      <div class="mt-2 flex items-center gap-2">
        <span class="text-[10px] font-semibold text-rose-300">HP</span>
        <XpBar
          :value="playerStore.healthPercentage"
          color="red"
          size="xs"
        />
        <span class="shrink-0 text-[10px] tabular-nums text-parchment-muted">
          {{ playerStore.currentHealth }}/{{ playerStore.maxHealth }}
        </span>
      </div>
    </div>

    <!-- nav -->
    <nav class="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
      <div class="space-y-1">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
          :class="item.match(route.path)
            ? 'bg-ember-400/10 text-ember-300 ring-1 ring-inset ring-ember-400/25'
            : 'text-parchment-muted hover:bg-white/[0.05] hover:text-parchment'"
          @click="emit('close')"
        >
          <component
            :is="item.icon"
            class="h-4 w-4"
          />
          {{ item.label }}
          <span
            v-if="item.to === '/bounties' && bountyStore.readyCount > 0"
            class="ml-auto rounded-full bg-ember-400 px-1.5 py-0.5 text-[9px] font-bold leading-none text-ink-950"
          >
            {{ bountyStore.readyCount }}
          </span>
        </NuxtLink>
      </div>

      <div
        v-for="group in groups"
        :key="group.label"
        class="space-y-1"
      >
        <h2 class="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-parchment-faint">
          {{ group.label }}
        </h2>

        <NuxtLink
          v-for="skill in group.skills"
          :key="skill.id"
          :to="`/skill/${skill.name}`"
          class="group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors"
          :class="isSkillRoute(skill.name)
            ? 'bg-white/[0.06] ring-1 ring-inset ring-white/10'
            : 'hover:bg-white/[0.04]'"
          @click="onSkillClick(skill)"
        >
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/30 text-sm ring-1 ring-white/[0.06] transition-transform group-hover:scale-105"
            :class="isSkillRoute(skill.name) ? 'ring-ember-400/30' : ''"
          >
            {{ skill.icon }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-1.5">
              <span
                class="truncate text-xs font-medium capitalize"
                :class="isSkillRoute(skill.name) ? 'text-parchment' : 'text-parchment-muted group-hover:text-parchment'"
              >
                {{ skill.name }}
              </span>
              <span
                v-if="gatherStore.isGathering && gatherStore.activeResource?.skillName === skill.name"
                class="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-ember-400"
              />
            </span>
            <span class="mt-1 flex items-center gap-2">
              <XpBar
                :value="levelProgress(skill)"
                color="moss"
                size="xs"
              />
              <span class="w-6 shrink-0 text-right text-[10px] tabular-nums text-parchment-faint">
                {{ skill.level }}
              </span>
            </span>
          </span>
        </NuxtLink>
      </div>
    </nav>

    <!-- footer -->
    <div class="border-t border-white/[0.07] px-4 py-3">
      <div class="flex items-center justify-between text-[10px] text-parchment-faint">
        <span class="inline-flex items-center gap-1.5">
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="saveStore.saveStatus === 'saving' ? 'animate-pulse bg-ember-400' : 'bg-moss-400'"
          />
          {{ saveLabel }}
        </span>
        <span class="tabular-nums">{{ formatNumber(skillStore.totalLevel) }}/{{ skillStore.maxTotalLevel }} levels</span>
      </div>
      <button
        class="mt-2 inline-flex items-center gap-1 text-[10px] text-parchment-faint transition-colors hover:text-blood-400"
        @click="reset"
      >
        <RotateCcw class="h-3 w-3" />
        Reset progress
      </button>
    </div>
  </aside>
</template>
