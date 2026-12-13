<script setup lang="ts">
const route = useRoute()
const main = ref<HTMLElement|null>(null)
watch(() => route.path, async () => { await nextTick(); main.value?.focus({preventScroll:true}) })
</script>
<template>
  <div class="site-layout">
    <a href="#main-content" class="sk-skip sk-button">Skip to content</a>
    <AppHeader/>
    <main ref="main" id="main-content" tabindex="-1"><slot/></main>
    <AppFooter/>
  </div>
</template>
<style scoped>
.site-layout { min-block-size:100vh; display:flex; flex-direction:column; overflow-wrap:anywhere; }
.site-layout > main { flex:1; min-inline-size:0; }
</style>
