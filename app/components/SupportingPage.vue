<script setup lang="ts">
import type { SupportingPageProps } from '../../types/ui'
import { supportingFor } from '~~/shared/site/navigation'

const props = defineProps<SupportingPageProps>()
const data = computed(() => supportingFor(props.page))
// Placeholder legal/contact/guidance pages must not be indexed as final content.
// Remove this guard only when their approved, verified content is published.
const unpublished = computed(() => props.page !== 'about')
useHead(() => ({
  title: data.value.label + ' | Skillor',
  meta: unpublished.value ? [{ name: 'robots', content: 'noindex, nofollow' }] : [],
}))
</script>

<template>
  <SkContainer width="focused">
    <SkSection heading-level="h1" heading-id="support-title" :title="data.label" :description="data.description">
      <div v-if="page==='about'" class="support-content">
        <section aria-labelledby="purpose-title">
          <h2 id="purpose-title">Knowledge that connects to practice</h2>
          <p>Skillor is an independent educational platform focused on making business and professional knowledge understandable, useful and approachable. A concept becomes valuable when you understand why it matters, where it applies and how to use it to make a decision or solve a problem.</p>
          <p>Whether you are studying, considering a career or strengthening your skills, you can explore a subject at your own pace and use different learning formats according to your goals.</p>
        </section>
        <section aria-labelledby="formats-title">
          <h2 id="formats-title">Different ways to explore knowledge</h2>
          <dl class="support-list">
            <div><dt><NuxtLink to="/learn">Learn</NuxtLink></dt><dd>Follow course outlines, modules and lessons to study a subject systematically.</dd></div>
            <div><dt><NuxtLink to="/articles">Articles</NuxtLink></dt><dd>Examine concepts, explanations and the reasoning behind business decisions.</dd></div>
            <div><dt><NuxtLink to="/careers">Careers</NuxtLink></dt><dd>Explore professional roles, responsibilities and relevant capabilities.</dd></div>
            <div><dt><NuxtLink to="/projects">Projects</NuxtLink></dt><dd>Apply knowledge to a practical problem and develop a reasoned outcome.</dd></div>
            <div><dt><NuxtLink to="/webinars">Webinars</NuxtLink></dt><dd>Explore scheduled or previous sessions where details are available.</dd></div>
            <div><dt><NuxtLink to="/resources">Resources</NuxtLink></dt><dd>Find supporting material for study, analysis and practical work.</dd></div>
          </dl>
        </section>
        <section aria-labelledby="approach-title">
          <h2 id="approach-title">Our learning approach</h2>
          <p>Start with a clear question, study the underlying concept, examine an example and practise using what you have learned. The paths can be complementary, but each area has its own purpose. Educational material supports your judgement; it does not guarantee employment, certification or a specific outcome.</p>
          <div class="sk-cta-actions support-actions">
            <NuxtLink to="/learn" class="sk-button sk-button--prominent">Explore courses <SkillorIcon name="arrow" :size="18" /></NuxtLink>
            <NuxtLink to="/careers" class="sk-button sk-button--secondary">Explore career paths</NuxtLink>
          </div>
        </section>
      </div>
      <div v-else-if="page==='guidance'" class="support-content">
        <section aria-labelledby="guidance-title">
          <h2 id="guidance-title">Clarify your next step</h2>
          <p>Before choosing a subject, course or career direction, write down what you want to understand, the skills you already have and any constraints on your time. Guidance is optional and separate from educational registration; a dedicated guidance service is not yet connected.</p>
        </section>
        <section aria-labelledby="questions-title">
          <h2 id="questions-title">Questions to help you plan</h2>
          <dl class="support-list">
            <div><dt>What am I trying to learn?</dt><dd>Define a concrete outcome, such as interpreting a financial statement or understanding customer research. <NuxtLink to="/learn">Explore courses.</NuxtLink></dd></div>
            <div><dt>What kind of work interests me?</dt><dd>Compare the responsibilities of different roles, then try a related task. <NuxtLink to="/careers">Explore careers.</NuxtLink></dd></div>
            <div><dt>How can I check my progress?</dt><dd>Choose a practice exercise or project and explain the reasoning behind your result. <NuxtLink to="/projects">Explore projects.</NuxtLink></dd></div>
          </dl>
          <p>For service availability, see <NuxtLink to="/contact">Contact</NuxtLink>.</p>
          <div class="sk-cta-actions support-actions">
            <NuxtLink class="sk-button sk-button--prominent" to="/learn">Choose a course <SkillorIcon name="arrow" :size="18" /></NuxtLink>
            <NuxtLink class="sk-button sk-button--secondary" to="/projects">Find a practice project</NuxtLink>
          </div>
        </section>
      </div>
      <div v-else-if="page==='contact'" class="support-content">
        <section aria-labelledby="contact-status">
          <h2 id="contact-status">Contact availability</h2>
          <p>Verified contact details and enquiry handling are not yet configured. This page does not collect personal information or accept enquiries.</p>
        </section>
        <section aria-labelledby="help-title">
          <h2 id="help-title">Find your starting point</h2>
          <dl class="support-list">
            <div><dt>Learning or course questions</dt><dd><NuxtLink to="/learn">Explore the course overviews and learning material.</NuxtLink></dd></div>
            <div><dt>Career or education planning</dt><dd><NuxtLink to="/guidance">Use the guidance questions to clarify your next step.</NuxtLink></dd></div>
            <div><dt>Platform information</dt><dd><NuxtLink to="/about">Understand Skillor's purpose and learning areas.</NuxtLink></dd></div>
          </dl>
          <div class="sk-cta-actions support-actions">
            <NuxtLink to="/guidance" class="sk-button">Explore guidance resources <SkillorIcon name="arrow" :size="18" /></NuxtLink>
            <NuxtLink to="/about" class="sk-button sk-button--secondary">About Skillor</NuxtLink>
          </div>
        </section>
      </div>
      <SkCard v-else>
        <p>The final reviewed {{data.label.toLowerCase()}} has not been published. This route reserves the approved destination without inventing legal terms.</p>
        <NuxtLink to="/about">About Skillor</NuxtLink>
      </SkCard>
    </SkSection>
  </SkContainer>
</template>

<style scoped>
.support-content { display: grid; gap: clamp(2rem, 5vw, 4rem); }
.support-content section { max-width: 48rem; }
.support-content h2 { font-size: clamp(1.6rem, 3vw, 2.25rem); letter-spacing: -.03em; margin: 0 0 1rem; }
.support-content p, .support-list dd { color: var(--sk-text-muted); line-height: 1.75; }
.support-list { margin: 1.5rem 0 0; }
.support-list > div { border-top: 1px solid var(--sk-border); padding-block: 1.1rem; }
.support-list dt { font-weight: 700; color: var(--sk-heading); }
.support-list dd { margin: .35rem 0 0; }
.support-list a, .support-content p a { text-decoration: none; font-weight: 600; }
.support-list a:hover, .support-content p a:hover { color: var(--sk-action-hover); }
.support-actions { margin-block-start: 1.5rem; }
</style>
