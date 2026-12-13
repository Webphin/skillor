<script setup lang="ts">
const config = useRuntimeConfig()
const view = ref<'d001' | 'd002' | 'd003'>('d002')
</script>
<template>
  <div>
    <NuxtRouteAnnouncer />
    <template v-if="config.public.reviewPublicOnly">
      <nav aria-label="Review specimens" class="review-switch"><button type="button" :aria-pressed="view==='d001'" @click="view='d001'">D001 · Colours</button><button type="button" :aria-pressed="view==='d002'" @click="view='d002'">D002 · Typography &amp; icons</button><button type="button" :aria-pressed="view==='d003'" @click="view='d003'">D003 · Layout &amp; components</button></nav>
      <ColourReview v-if="view==='d001'" />
      <TypographyReview v-else-if="view==='d002'" />
      <LayoutReview v-else />
    </template>
    <NuxtWelcome v-else />
  </div>
</template>
<style scoped>
.review-switch{display:flex;flex-wrap:wrap;gap:.5rem;padding:.65rem 1rem;border-bottom:1px solid var(--sk-border);justify-content:center}
.review-switch button{min-height:44px;background:var(--sk-canvas);border:1px solid var(--sk-control-border);color:var(--sk-heading);border-radius:.4rem;padding:.45rem .8rem;cursor:pointer}
.review-switch button[aria-pressed=true]{background:var(--sk-surface-selected);border-color:var(--sk-action);color:var(--sk-action);font-weight:600}

.review-switch { box-sizing:border-box; min-inline-size:0; }
.review-switch button { min-inline-size:0; max-inline-size:100%; overflow-wrap:anywhere; white-space:normal; box-sizing:border-box; }
</style>
