<script setup lang="ts">
import type { ArticleTileProps, IconName } from '../../types/ui'

const props = defineProps<ArticleTileProps>()
const appearances = {
  course: { icon:'learning', accent:'#147d80', tint:'#e8f5f3', action:'View course' },
  lesson: { icon:'learning', accent:'#147d80', tint:'#e8f5f3', action:'View lesson' },
  article: { icon:'learning', accent:'#b45309', tint:'#fff3e3', action:'Read article' },
  career: { icon:'careers', accent:'#7355ad', tint:'#f1ecfa', action:'Explore career' },
  project: { icon:'technology', accent:'#39734d', tint:'#edf5ed', action:'View project' },
  webinar: { icon:'play', accent:'#a34b63', tint:'#fbeff3', action:'View webinar' },
  resource: { icon:'download', accent:'#0054df', tint:'#eaf2ff', action:'View resource' },
} as const
const style = computed(() => appearances[props.item.type])
const subject = computed(() => props.detail?.subjects?.[0]?.toLowerCase())
const symbol = computed<IconName>(() => {
  if (props.item.type !== 'article') return style.value.icon
  if (subject.value === 'finance') return 'finance'
  if (subject.value === 'marketing') return 'people'
  if (subject.value === 'operations' || subject.value === 'technology') return 'technology'
  return 'learning'
})
</script>

<template>
  <NuxtLink :to="item.url" class="tile" :class="{ lead, compact }" :style="{'--tile-accent':style.accent,'--tile-tint':style.tint}">
    <span class="art" aria-hidden="true">
      <EducationalIllustration v-if="lead && item.type === 'article' && subject === 'finance'" concept="finance" />
      <SkillorIcon v-else :name="symbol" weight="regular" :size="36" />
    </span>
    <span class="copy">
      <span class="subject">{{ detail?.subjects?.join(' · ') }}</span>
      <strong>{{ item.title }}</strong>
      <span v-if="item.summary" class="summary">{{ item.summary }}</span>
      <span v-if="detail?.minutes" class="estimate">{{ detail.minutes }} min read</span>
      <span v-if="item.type === 'course' && detail?.lessons" class="estimate">{{ detail.lessons }} lessons · {{ detail.modules }} modules<span v-if="detail.level"> · {{ detail.level }}</span></span>
      <span v-if="item.type === 'webinar' && detail?.startsAt && detail.timeZone" class="estimate">{{ detail.cancelled ? 'Cancelled' : detail.eventStatus === 'upcoming' ? 'Upcoming' : 'Previous' }} · {{ new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:detail.timeZone}).format(new Date(detail.startsAt)) }} ({{detail.timeZone}})</span>
      <span v-if="detail?.format" class="estimate">{{ detail.format }}</span>
      <span class="action">{{ style.action }} <SkillorIcon name="arrow" :size="17" /></span>
    </span>
    <SkillorIcon v-if="!lead" class="small-arrow" name="arrow" :size="16" />
  </NuxtLink>
</template>

<style scoped>
.tile { display:flex; flex-direction:column; gap:1rem; padding:1.15rem; border:1px solid var(--sk-border); border-radius:1.1rem; background:white; text-decoration:none; color:var(--sk-heading); min-width:0 }
.tile:hover,.tile:focus-visible { border-color:var(--sk-action) }
.art { display:grid; place-items:center; background:var(--tile-tint); color:var(--tile-accent); min-height:7rem; border-radius:.75rem }
.art :deep(.education-art) { width:90%; max-height:15rem }
.copy { display:flex; flex-direction:column; gap:.8rem; flex:1; min-width:0; overflow-wrap:anywhere }
strong { font-size:1.18rem; line-height:1.45 }
.subject { font-size:.8rem; color:var(--tile-accent); text-transform:uppercase; letter-spacing:.035em }
.summary,.estimate { color:var(--sk-text-muted); line-height:1.5 }
.estimate,.action { font-size:.91rem }
.action { display:flex; justify-content:space-between; align-items:center; gap:.5rem; color:var(--sk-action); margin-top:auto }
.small-arrow { display:none }
.compact { flex-direction:row; align-items:center }
.compact .art { width:4.5rem; min-height:0; flex-shrink:0; aspect-ratio:1 }
.compact .summary,.compact .action { display:none }
.compact .small-arrow { display:block }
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
  .tile:not(.lead) .action,.tile:not(.lead) .summary { display:none }
  .tile:not(.lead) .estimate { font-size:.82rem }
}
</style>
