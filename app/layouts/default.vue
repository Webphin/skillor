<script setup lang="ts">
import { sections } from '~~/shared/site/navigation'
const route = useRoute()
const error = useError()
// Detail pages supply their own closing action using the resolved content record.
const detailPage = computed(() => sections.some(section => route.path.startsWith(section.path + '/') && route.path !== section.path + '/'))
const main = ref<HTMLElement|null>(null)
watch(() => route.path, async () => { await nextTick(); main.value?.focus({preventScroll:true}) })
</script>
<template>
  <div class="site-layout">
    <a href="#main-content" class="sk-skip sk-button">Skip to content</a>
    <AppHeader/>
    <main ref="main" id="main-content" tabindex="-1">
      <slot/>
      <AppClosingCta v-if="error || !detailPage" />
    </main>
    <AppFooter/>
  </div>
</template>
<style scoped>
.site-layout { min-block-size:100vh; display:flex; flex-direction:column; overflow-wrap:anywhere; }
.site-layout > main { flex:1; min-inline-size:0; }
</style>
