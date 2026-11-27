<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sparkles, X } from 'lucide-vue-next'
import { formatDuration, formatNumber } from '~/lib/game'
import { useSaveStore } from '~/composable/useSave'

const saveStore = useSaveStore()

const report = computed(() => saveStore.offlineReport)
const hasActions = computed(() => (report.value?.actions ?? 0) > 0)
</script>

<template>
  <Transition
    enter-active-class="transition duration-500 ease-out"
    enter-from-class="opacity-0 translate-y-4"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 translate-y-2"
  >
    <div
      v-if="report"
      class="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-ember-400/25 bg-ink-850/95 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ember-400/25 bg-ember-400/10">
          <Moon
            v-if="!hasActions"
            class="h-5 w-5 text-ember-300"
          />
          <Sparkles
            v-else
            class="h-5 w-5 text-ember-300"
          />
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="heading text-sm font-semibold text-ember-300">
            Welcome back
          </h3>
          <p class="mt-1 text-xs leading-relaxed text-parchment-muted">
            <template v-if="hasActions">
              You were away for <span class="text-parchment">{{ formatDuration(report.seconds) }}</span>.
              Your character gathered
              <span class="font-semibold text-parchment">{{ formatNumber(report.actions) }}× {{ report.itemName }}</span>
              and earned
              <span class="font-semibold text-ember-300">{{ formatNumber(report.xp) }} XP</span>.
            </template>
            <template v-else>
              You were away for <span class="text-parchment">{{ formatDuration(report.seconds) }}</span>.
              Combat is paused while you are away — gatherers keep working.
            </template>
          </p>
        </div>
        <button
          class="rounded-lg p-1 text-parchment-faint transition-colors hover:bg-white/5 hover:text-parchment"
          aria-label="Dismiss"
          @click="saveStore.dismissOfflineReport()"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>
