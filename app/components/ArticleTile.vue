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
const hasIllustration = computed(() => Boolean(concept.value && !props.compact))
</script>

<template>
  <NuxtLink
    :to="item.url"
    class="tile"
    :class="{ lead, compact, illustrated: hasIllustration }"
    :style="{ '--tile-accent': appearance.accent, '--tile-tint': appearance.tint }"
  >
    <span v-if="hasIllustration && concept" class="art" aria-hidden="true">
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
.tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--sk-border);
  border-radius: var(--sk-radius-card);
  background: var(--sk-canvas);
  color: var(--sk-heading);
  text-decoration: none;
  overflow-wrap: anywhere;
  box-shadow: 0 2px 5px rgb(20 44 66 / .025);
  transition: border-color var(--sk-motion-card), box-shadow var(--sk-motion-card);
}
.tile:hover, .tile:focus-visible {
  color: var(--sk-heading);
  border-color: var(--sk-action);
  box-shadow: 0 .4rem 1.15rem rgb(20 44 66 / .09);
}
.art {
  display: grid;
  place-items: center;
  background: var(--tile-tint);
  border-radius: calc(var(--sk-radius-card) - 1px) calc(var(--sk-radius-card) - 1px) 0 0;
  min-height: 8rem;
  aspect-ratio: 2.1;
  padding: .75rem;
}
.art :deep(.education-art) { height: 100%; max-height: 11rem; max-width: 100%; width: auto; }
.copy {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  gap: .65rem;
  padding: 1.2rem 1.25rem;
}
.tile-kicker { display: flex; align-items: center; gap: .7rem; }
.type-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.65rem;
  height: 2.65rem;
  border-radius: .55rem;
  color: var(--tile-accent);
  background: var(--tile-tint);
}
.tile-classification { min-width: 0; display: grid; gap: .1rem; }
.type { font-size: .8rem; font-weight: 650; color: var(--tile-accent); }
.subject { font-size: .8rem; color: var(--sk-text-muted); line-height: 1.4; }
strong { font-size: 1.14rem; line-height: 1.35; font-weight: 650; letter-spacing: -.015em; }
.summary { font-size: .94rem; color: var(--sk-text-muted); line-height: 1.55; }
.metadata { display: flex; flex-wrap: wrap; gap: .35rem .75rem; color: var(--sk-text-muted); font-size: .82rem; }
.metadata:empty { display: none; }
.action {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: .5rem;
  margin-top: auto;
  padding-top: .9rem;
  border-top: 1px solid var(--sk-border);
  color: var(--sk-action);
  font-size: .92rem;
  font-weight: 650;
}
.action svg { flex: none; }
.lead { border-radius: var(--sk-radius-feature); }
.lead.illustrated { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); }
.lead .art { aspect-ratio: auto; min-height: 15rem; border-radius: calc(var(--sk-radius-feature) - 1px) 0 0 calc(var(--sk-radius-feature) - 1px); }
.lead .art :deep(.education-art) { width: 100%; height: auto; max-height: 17rem; }
.lead .copy { align-self: center; padding: clamp(1.35rem, 3vw, 2.3rem); gap: .85rem; }
.lead strong { font-size: clamp(1.4rem, 2.3vw, 1.9rem); }
.lead .summary { font-size: 1.02rem; max-width: 65ch; }
.lead .action { justify-content: flex-start; }
.compact .copy { gap: .5rem; }
@media (max-width: 47.99rem) {
  .tile:not(.lead) { display: grid; grid-template-columns: minmax(0, 1fr); }
  .tile:not(.lead).illustrated { grid-template-columns: 5.5rem minmax(0, 1fr); align-items: start; padding: .9rem; gap: .85rem; }
  .tile:not(.lead) .art { aspect-ratio: 1; min-height: 0; width: 100%; padding: .15rem; border-radius: .55rem; }
  .tile:not(.lead).illustrated .copy { padding: 0; }
  .tile:not(.lead) .copy { gap: .45rem; }
  .tile:not(.lead) strong { font-size: 1.05rem; }
  .tile:not(.lead) .summary { font-size: .88rem; }
  .tile:not(.lead) .action { padding-top: .6rem; }
  .lead.illustrated { display: flex; }
  .lead .art { min-height: 9rem; max-height: 10rem; border-radius: calc(var(--sk-radius-feature) - 1px) calc(var(--sk-radius-feature) - 1px) 0 0; }
  .lead .art :deep(.education-art) { width: auto; height: 100%; max-height: 8.5rem; }
  .lead .copy { align-self: stretch; }
}
@media (max-width: 23rem) {
  .tile:not(.lead).illustrated { grid-template-columns: 4rem minmax(0, 1fr); gap: .65rem; padding: .75rem; }
}
</style>
