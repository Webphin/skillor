<script setup lang="ts">
import type { ArticleTileProps, IconName } from '../../types/ui'

const props = defineProps<ArticleTileProps>()
const subject = computed(() => props.detail?.subjects?.[0]?.toLowerCase())
const symbol = computed<IconName>(() => {
  if (subject.value === 'finance') return 'finance'
  if (subject.value === 'marketing') return 'people'
  if (subject.value === 'operations' || subject.value === 'technology') return 'technology'
  return 'learning'
})
</script>

<template>
  <NuxtLink :to="item.url" class="tile" :class="{ lead }" :aria-label="item.title">
    <span class="art" aria-hidden="true">
      <EducationalIllustration v-if="lead && subject === 'finance'" concept="finance" />
      <SkillorIcon v-else :name="symbol" weight="regular" :size="36" />
    </span>
    <span class="copy">
      <span class="subject">{{ detail?.subjects?.join(' · ') }}</span>
      <strong>{{ item.title }}</strong>
      <span v-if="lead && item.summary" class="summary">{{ item.summary }}</span>
      <span v-if="detail?.minutes" class="estimate">{{ detail.minutes }} min read</span>
      <span class="action">Read article <SkillorIcon name="arrow" :size="17" /></span>
    </span>
    <SkillorIcon v-if="!lead" class="small-arrow" name="arrow" :size="16" />
  </NuxtLink>
</template>

<style scoped>
.tile { display:flex; flex-direction:column; gap:1rem; padding:1.15rem; border:1px solid var(--sk-border); border-radius:1.1rem; background:white; text-decoration:none; color:var(--sk-heading); min-width:0 }
.tile:hover,.tile:focus-visible { border-color:var(--sk-action) }
.art { display:grid; place-items:center; background:#fff4e3; color:#a74d09; min-height:7rem; border-radius:.75rem }
.art :deep(.education-art) { width:90%; max-height:15rem }
.copy { display:flex; flex-direction:column; gap:.8rem; flex:1; min-width:0; overflow-wrap:anywhere }
strong { font-size:1.18rem; line-height:1.45 }
.subject { font-size:.8rem; color:#95450b; text-transform:uppercase; letter-spacing:.035em }
.summary,.estimate { color:var(--sk-text-muted); line-height:1.5 }
.estimate,.action { font-size:.91rem }
.action { display:flex; justify-content:space-between; align-items:center; gap:.5rem; color:var(--sk-action); margin-top:auto }
.small-arrow { display:none }
.lead { display:grid; grid-template-columns:36% minmax(0,1fr); gap:1.6rem; padding:1.6rem }
.lead .copy { align-self:center; padding-block:.75rem }
.lead strong { font-size:clamp(1.25rem,2vw,1.7rem) }
.lead .action { justify-content:start }
@media(max-width:47.99rem) {
  .tile { padding:1rem; gap:.9rem; flex-direction:row; align-items:center }
  .lead { display:flex; flex-direction:column; align-items:stretch }
  .lead .copy { align-self:stretch; padding:0 }
  .lead .art { height:8rem }
  .lead .art :deep(.education-art) { height:7rem }
  .tile:not(.lead) .art { min-height:0; width:clamp(3rem,16vw,4.5rem); aspect-ratio:1 }
  .tile:not(.lead) strong { font-size:1rem }
  .tile:not(.lead) .subject { text-transform:none }
  .copy { gap:.45rem }
  .small-arrow { display:block }
  .action,.summary,.tile:not(.lead) .estimate { display:none }
}
</style>
