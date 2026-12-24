<script setup lang="ts">
const router = useRouter()
const navigating = ref(false)
const takingLonger = ref(false)
let pending: ReturnType<typeof setTimeout> | undefined
let longWait: ReturnType<typeof setTimeout> | undefined
let removeBefore: (() => void) | undefined
let removeAfter: (() => void) | undefined
let removeError: (() => void) | undefined
function reset() {
  if (pending !== undefined) clearTimeout(pending)
  pending = undefined
  if (longWait !== undefined) clearTimeout(longWait)
  longWait = undefined
  navigating.value = false
  takingLonger.value = false
}
onMounted(() => {
  removeBefore = router.beforeEach((to, from) => {
    reset()
    if (to.fullPath === from.fullPath) return
    // Avoid flashing on immediate navigation; indicate genuinely slow transitions.
    pending = setTimeout(() => { navigating.value = true }, 180)
    longWait = setTimeout(() => { takingLonger.value = true }, 3000)
  })
  removeAfter = router.afterEach(reset)
  removeError = router.onError(reset)
})
onUnmounted(() => {
  removeBefore?.()
  removeAfter?.()
  removeError?.()
  reset()
})
</script>
<template>
  <Transition name="navigation-status">
    <div v-if="navigating" class="navigation-status" role="status" aria-live="polite" aria-atomic="true">
      <span class="navigation-status-spinner" aria-hidden="true" />
      <span>{{ takingLonger ? 'Still loading this page…' : 'Opening page…' }}</span>
    </div>
  </Transition>
</template>
<style scoped>
.navigation-status{position:fixed;inset-inline-end:clamp(1rem,3vw,2rem);inset-block-end:clamp(1rem,3vw,2rem);z-index:70;display:flex;align-items:center;gap:.8rem;max-width:calc(100vw - 2rem);padding:.85rem 1.15rem;border-radius:var(--sk-radius-control);background:var(--sk-heading);color:var(--sk-canvas);box-shadow:var(--sk-shadow-overlay);font-family:var(--sk-font-ui);font-size:.9rem;line-height:1.4;pointer-events:none}
.navigation-status-spinner{width:1.05rem;height:1.05rem;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:navigation-turn .85s linear infinite;flex:none}
@keyframes navigation-turn{to{transform:rotate(360deg)}}
.navigation-status-enter-active,.navigation-status-leave-active{transition:opacity .15s ease,transform .15s ease}
.navigation-status-enter-from,.navigation-status-leave-to{opacity:0;transform:translateY(.4rem)}
@media(prefers-reduced-motion:reduce){.navigation-status-spinner{animation:none;border-right-color:currentColor}.navigation-status-enter-active,.navigation-status-leave-active{transition:none}}
</style>
