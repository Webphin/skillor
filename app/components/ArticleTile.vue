<script setup lang="ts">
import type { ArticleTileProps, IconName, IllustrationConcept } from '../../types/ui'

const props = defineProps<ArticleTileProps>()
const appearances = {
  course: { icon: 'learning', accent: 'var(--sk-accent-teal)', tint: 'var(--sk-accent-teal-bg)', action: 'View course', label: 'Course' },
  lesson: { icon: 'learning', accent: 'var(--sk-accent-teal)', tint: 'var(--sk-accent-teal-bg)', action: 'View lesson', label: 'Lesson' },
  article: { icon: 'learning', accent: 'var(--sk-accent-amber)', tint: 'var(--sk-accent-amber-bg)', action: 'Read article', label: 'Article' },
  career: { icon: 'careers', accent: 'var(--sk-accent-violet)', tint: 'var(--sk-accent-violet-bg)', action: 'Explore career', label: 'Career guide' },
  project: { icon: 'technology', accent: 'var(--sk-accent-forest)', tint: 'var(--sk-accent-forest-bg)', action: 'View project', label: 'Project' },
  webinar: { icon: 'play', accent: 'var(--sk-accent-rose)', tint: 'var(--sk-accent-rose-bg)', action: 'View webinar', label: 'Webinar' },
  resource: { icon: 'download', accent: 'var(--sk-accent-royal)', tint: 'var(--sk-accent-royal-bg)', action: 'View resource', label: 'Resource' },
} as const
const appearance = computed(() => appearances[props.item.type])
const subject = computed(() => props.detail?.subjects?.[0]?.toLowerCase())
const concept = computed<IllustrationConcept | undefined>(() => {
  if (props.item.type !== 'article') return undefined
  if (subject.value === 'finance' || subject.value === 'marketing' || subject.value === 'technology') return subject.value
  return undefined
})
const symbol = computed<IconName>(() => {
  if (props.item.type !== 'article') return appearance.value.icon
  if (subject.value === 'finance') return 'finance'
  if (subject.value === 'marketing') return 'people'
  if (subject.value === 'operations' || subject.value === 'technology') return 'technology'
  return 'learning'
})
const hasIllustration = computed(() => Boolean(concept.value && props.lead && !props.compact))
</script>

<template>
  <NuxtLink
    :to="item.url"
    class="tile"
    :class="{ lead, compact, illustrated: hasIllustration }"
    :style="{ '--tile-accent': appearance.accent, '--tile-tint': appearance.tint }"
  >
    <span v-if="hasIllustration && concept" class="art" :class="'concept-' + concept" aria-hidden="true">
      <EducationalIllustration :concept="concept" />
    </span>
    <span class="copy">
      <span class="tile-kicker">
        <span v-if="!hasIllustration" class="type-icon"><SkillorIcon :name="symbol" :size="23" /></span>
        <span class="tile-classification">
          <span class="type">{{ appearance.label }}</span>
          <span v-if="detail?.subjects?.length" class="subject">{{ detail.subjects.join(' · ') }}</span>
        </span>
      </span>
      <strong>{{ item.title }}</strong>
      <span v-if="item.summary" class="summary">{{ item.summary }}</span>
      <span class="metadata">
        <span v-if="item.type === 'article' && detail?.minutes" class="estimate">{{ detail.minutes }} min read</span>
        <span v-if="item.type === 'article' && detail?.date" class="estimate">{{ new Date(detail.date).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }) }}</span>
        <span v-if="item.type === 'course' && detail?.lessons" class="estimate">{{ detail.lessons }} lessons<span v-if="detail.modules"> · {{ detail.modules }} modules</span></span>
        <span v-if="detail?.level" class="estimate">{{ detail.level }}</span>
        <span v-if="item.type === 'webinar' && detail?.startsAt && detail.timeZone" class="estimate">
          {{ detail.cancelled ? 'Cancelled' : detail.eventStatus === 'upcoming' ? 'Upcoming' : 'Previous' }} ·
          {{ new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: detail.timeZone }).format(new Date(detail.startsAt)) }} ({{ detail.timeZone }})
        </span>
        <span v-if="detail?.format" class="estimate">{{ detail.format }}</span>
      </span>
      <span class="action">{{ appearance.action }} <SkillorIcon name="arrow" :size="18" /></span>
    </span>
  </NuxtLink>
</template>

<style scoped>
.tile { display:flex; flex-direction:column; min-width:0; border:1px solid var(--sk-border); background:var(--sk-canvas); color:var(--sk-heading); border-radius:var(--sk-radius-card); text-decoration:none; overflow-wrap:anywhere; transition:transform var(--sk-motion-card) var(--sk-ease),border-color var(--sk-motion-card),box-shadow var(--sk-motion-card); }
.tile:hover,.tile:focus-visible { color:var(--sk-heading); border-color:var(--sk-action); box-shadow:var(--sk-shadow-raised); }
.tile:hover { transform:translateY(-3px); }
.art { display:grid; place-items:center; margin:.65rem .65rem 0; padding:.8rem; aspect-ratio:2.05; min-height:8rem; background:var(--tile-tint); border-radius:var(--sk-radius-control); }
.art.concept-finance { background:var(--sk-accent-teal-bg); }
.art.concept-marketing { background:var(--sk-accent-amber-bg); }
.art.concept-technology { background:var(--sk-accent-violet-bg); }
.art :deep(.education-art) { max-width:100%; max-height:11rem; width:auto; height:100%; }
.copy { display:flex; flex-direction:column; flex:1; min-width:0; gap:.75rem; padding:1.45rem; }
.tile-kicker { display:flex; align-items:center; gap:.7rem; }
.type-icon { display:grid; place-items:center; flex:none; width:2.9rem; height:2.9rem; border-radius:var(--sk-radius-control); background:var(--tile-tint); color:var(--tile-accent); }
.tile-classification { display:grid; min-width:0; gap:.1rem; }
.type { font-size:.82rem; font-weight:600; color:var(--sk-text-muted); }
.subject { font-size:.8rem; color:var(--sk-text-muted); line-height:1.45; }
strong { font-size:1.2rem; line-height:1.3; letter-spacing:-.025em; font-weight:650; }
.summary { font-size:.94rem; color:var(--sk-text-muted); line-height:1.62; }
.metadata { display:flex; flex-wrap:wrap; gap:.3rem .75rem; color:var(--sk-text-muted); font-size:.82rem; }
.metadata:empty { display:none; }
.action { display:flex; align-items:center; gap:.5rem; margin-top:auto; padding-top:.5rem; color:var(--sk-action); font-size:.92rem; font-weight:600; }
.action svg { flex:none; transition:transform var(--sk-motion-card) var(--sk-ease); }
.tile:hover .action svg { transform:translateX(3px); }
.lead { border-radius:var(--sk-radius-feature); }
.lead.illustrated { display:grid; grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr); }
.lead .art { aspect-ratio:auto; min-height:15rem; margin:.75rem 0 .75rem .75rem; }
.lead .art :deep(.education-art) { width:100%; height:auto; max-height:17rem; }
.lead .copy { align-self:center; padding:clamp(1.5rem,3vw,2.5rem); }
.lead strong { font-family:var(--sk-font-editorial); font-size:clamp(1.6rem,2.8vw,2.3rem); font-weight:600; }
.lead .summary { font-size:1.02rem; max-width:65ch; }
.compact .copy { gap:.55rem; }
@media(max-width:47.99rem) { .lead.illustrated { display:flex; } .lead .art { margin:.65rem .65rem 0; min-height:9rem; max-height:10rem; } .lead .art :deep(.education-art) { width:auto; height:100%; max-height:8.5rem; } .lead .copy { align-self:stretch; } .copy { padding:1.2rem; } }
</style>
