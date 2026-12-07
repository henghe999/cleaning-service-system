<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import ApiInspectorDrawer from '@/components/ApiInspectorDrawer.vue'
import CommandPalette from '@/components/CommandPalette.vue'

const paletteRef = ref<InstanceType<typeof CommandPalette> | null>(null)
</script>

<template>
  <div class="app-shell">
    <AppHeader @open-palette="paletteRef?.openPalette()" />
    <main class="app-main">
      <RouterView v-slot="{ Component, route }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" :key="route.fullPath" />
        </Transition>
      </RouterView>
    </main>
    <AppFooter />
    <ApiInspectorDrawer />
    <CommandPalette ref="paletteRef" />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
}
</style>
