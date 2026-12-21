<script setup lang="ts">
const router = useRouter()
const nuxtApp = useNuxtApp()
const navigating = ref(false)

// Start before the address bar changes, so the previous page is never
// presented as though it belongs to the destination URL.
const removeBeforeEach = router.beforeEach((to, from) => {
  if (to.fullPath !== from.fullPath) navigating.value = true
})
const removeAfterEach = router.afterEach((_to, _from, failure) => {
  if (failure) navigating.value = false
})
const removeRouterError = router.onError(() => { navigating.value = false })
const removePageFinish = nuxtApp.hook('page:finish', () => { navigating.value = false })
const removeAppError = nuxtApp.hook('app:error', () => { navigating.value = false })

onBeforeUnmount(() => {
  removeBeforeEach()
  removeAfterEach()
  removeRouterError()
  removePageFinish()
  removeAppError()
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage :page-key="route => route.fullPath" />
  </NuxtLayout>
  <div v-if="navigating" class="route-loading" role="status" aria-live="polite" aria-label="Loading the requested page">
    <span class="route-loading__indicator" aria-hidden="true" />
    <span class="route-loading__text">Loading page…</span>
  </div>
</template>

<style scoped>
.route-loading {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 1rem;
  background: var(--sk-canvas, #fff);
  color: var(--sk-heading, #17253b);
}
.route-loading__indicator {
  inline-size: 2rem;
  block-size: 2rem;
  border: 3px solid var(--sk-border, #ddd);
  border-block-start-color: var(--sk-action, #2463d4);
  border-radius: 50%;
  animation: route-spin .7s linear infinite;
}
.route-loading__text { font: inherit; font-weight: 600; }
@keyframes route-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .route-loading__indicator { animation: none; }
}
</style>
