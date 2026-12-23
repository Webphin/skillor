<script setup lang="ts">
import { journeyFor } from '~~/shared/site/system-journeys'
import type { SystemLearningJourneyProps } from '../../types/system-journeys.ts'
const props = defineProps<SystemLearningJourneyProps>()
const journey = computed(() => journeyFor(props.system))
</script>

<template>
  <section class="learning-journey" :aria-labelledby="'journey-heading-' + system">
    <SkContainer>
      <div class="journey-heading">
        <p class="eyebrow">A practical method</p>
        <h2 :id="'journey-heading-' + system">{{ journey.heading }}</h2>
        <p>{{ journey.introduction }}</p>
      </div>
      <ol class="journey-steps">
        <li v-for="(stage, index) in journey.stages" :key="stage.title">
          <span class="step-index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          <div>
            <h3>{{ stage.title }}</h3>
            <p>{{ stage.detail }}</p>
          </div>
        </li>
      </ol>
      <p class="evidence"><strong>What meaningful progress looks like</strong> {{ journey.evidence }}</p>
    </SkContainer>
  </section>
</template>

<style scoped>
.learning-journey{padding-block:clamp(3.5rem,7vw,6rem);background:var(--sk-canvas);color:var(--sk-text)}
.journey-heading{max-width:68ch;margin-bottom:clamp(2rem,4vw,3.5rem)}
.eyebrow{text-transform:uppercase;letter-spacing:.11em;font-size:.78rem;font-weight:700;color:var(--sk-action);margin:0 0 1rem}
h2{font-family:var(--sk-font-sans,system-ui,sans-serif);font-size:clamp(2rem,4vw,3.6rem);letter-spacing:-.045em;line-height:1.1;margin:0 0 1.15rem}
.journey-heading>p:last-child{font-size:1.08rem;line-height:1.7;color:var(--sk-text-muted);margin:0}
.journey-steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 clamp(1.5rem,5vw,5rem);list-style:none;margin:0;padding:0}
.journey-steps li{display:flex;gap:1.1rem;align-items:flex-start;padding:1.6rem 0;border-top:1px solid var(--sk-border)}
.step-index{font-size:.8rem;line-height:1.8;font-weight:700;letter-spacing:.06em;color:var(--sk-action);font-variant-numeric:tabular-nums}
h3{font-family:var(--sk-font-sans,system-ui,sans-serif);font-size:1.2rem;letter-spacing:-.025em;margin:0 0 .5rem}
.journey-steps p{margin:0;line-height:1.7;color:var(--sk-text-muted)}
.evidence{max-width:72ch;margin:2rem 0 0;padding-left:1.1rem;border-left:3px solid var(--sk-action);line-height:1.7;color:var(--sk-text)}
.evidence strong{display:block;margin-bottom:.35rem}
@media(max-width:700px){.journey-steps{grid-template-columns:minmax(0,1fr)}.journey-steps li{padding:1.25rem 0}.evidence{margin-top:1.25rem}}
@media(prefers-reduced-motion:reduce){.learning-journey *{scroll-behavior:auto}}
</style>
