<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '~/components/layout/Sidebar.vue'
import TopBar from '~/components/layout/TopBar.vue'
import OfflineBanner from '~/components/layout/OfflineBanner.vue'
import Toaster from '~/components/ui/toast/Toaster.vue'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSaveStore } from '~/composable/useSave'

const route = useRoute()
const saveStore = useSaveStore()
const playerStore = usePlayerStore()
const sidebarOpen = ref(false)

watch(() => route.fullPath, () => {
  sidebarOpen.value = false
})

onMounted(() => {
  saveStore.start()
})
</script>

<template>
  <div class="relative flex min-h-screen">
    <div
      class="grain"
      aria-hidden="true"
    />

    <Transition
      enter-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        @click="sidebarOpen = false"
      />
    </Transition>

    <Sidebar
      :open="sidebarOpen"
      @close="sidebarOpen = false"
    />

    <div class="relative z-10 flex min-w-0 flex-1 flex-col">
      <TopBar @toggle="sidebarOpen = true" />

      <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <slot />
      </main>

      <footer class="mx-auto w-full max-w-7xl px-4 pb-6 text-center text-[10px] uppercase tracking-[0.2em] text-parchment-faint/60 sm:px-6 lg:px-8">
        Emberfall · keep the fire alive
      </footer>
    </div>

    <div
      v-if="playerStore.levelPulse > 0"
      :key="playerStore.levelPulse"
      class="level-flash pointer-events-none fixed inset-0 z-[70] bg-[radial-gradient(circle_at_50%_60%,rgba(230,178,118,0.35),transparent_55%)]"
    />

    <Toaster />
    <OfflineBanner />
  </div>
</template>
