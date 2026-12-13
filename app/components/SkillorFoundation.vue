<script setup lang="ts">
const topics = [
  { name: 'Finance', description: 'Explore how revenue, costs and margins shape a business decision.', icon: 'finance', tone: 'teal' },
  { name: 'Marketing', description: 'Understand how a business connects with the people it serves.', icon: 'marketing', tone: 'amber' },
  { name: 'Technology', description: 'Explore how digital tools help solve practical business problems.', icon: 'technology', tone: 'violet' }
] as const
const selectedTopic = ref<string>('Finance')
const compact = ref(false)
const name = ref('')
const submitted = ref(false)
const invalid = computed(() => submitted.value && !name.value.trim())
const dialog = ref<{ open: () => void; close: () => void } | null>(null)
const feedback = ref<'loading' | 'empty' | 'error' | 'success'>('success')
const states = ['loading', 'empty', 'error', 'success'] as const
const message = computed(() => ({
  loading: 'Retrieving example content.',
  empty: 'No items match this example.',
  error: 'The example could not be loaded. Try again.',
  success: 'Example content is available.'
})[feedback.value])
function selectTopic(topic: string) { selectedTopic.value = topic }
function openDiscussion(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
  dialog.value?.open()
}
</script>

<template>
  <div class="foundation">
    <a class="sk-skip sk-button" href="#main-content">Skip to content</a>
    <header class="site-header">
      <SkContainer><div class="header-inner"><strong class="brand">Skillor</strong><span class="sk-secondary">Learning foundations</span></div></SkContainer>
    </header>

    <main id="main-content" tabindex="-1">
      <div class="hero-surface">
        <SkContainer>
          <section class="hero">
            <div class="hero-copy">
              <p class="sk-secondary">Learn with purpose</p>
              <h1 class="sk-display">Understand business.<br />Build practical skills.</h1>
              <p>Explore ideas through clear explanations, meaningful examples and a consistent learning experience.</p>
              <a class="sk-button sk-button--prominent" href="#topics">Explore examples <SkillorIcon name="arrow" :size="20" /></a>
            </div>
            <div class="hero-art"><EducationalIllustration concept="finance" /></div>
          </section>
        </SkContainer>
      </div>

      <SkContainer>
        <SkSection heading-id="topics" title="Explore business ideas" description="Illustrative learning topics, presented with a shared visual language.">
          <div class="sk-grid topic-grid">
            <SkTopicCard v-for="topic in topics" :key="topic.name" :topic="topic" :selected="selectedTopic === topic.name" @select="selectTopic(topic.name)" />
          </div>
          <p class="selection-summary" role="status">Selected topic: <strong>{{ selectedTopic }}</strong></p>
        </SkSection>

        <SkSection heading-id="reading" title="Read and reason" description="Editorial typography for extended reading, with clear numerical information and supporting controls.">
          <div class="reading-layout">
            <SkCard class="reading-card">
              <article class="sk-editorial">
                <p class="sk-secondary">Illustrative business case</p>
                <h2>What makes a business decision good?</h2>
                <p>A useful decision begins with a clear understanding of the problem. Before selecting a course of action, examine the information available and consider the people affected by the outcome.</p>
                <p><em>Good reasoning is not simply finding an answer.</em> It is understanding why an answer makes sense, what assumptions support it and what could change it.</p>
                <p>Compare the figures in the example, then consider how the interpretation might change if costs increased.</p>
              </article>
              <SkButton variant="secondary" @click="openDiscussion">Open discussion <SkillorIcon name="arrow" :size="20" /></SkButton>
            </SkCard>
            <SkCard>
              <h3>Illustrative figures</h3>
              <div class="sk-table-scroll" tabindex="0" role="region" aria-label="Illustrative financial table">
                <table class="sk-tabular">
                  <caption>Revenue and cost by month</caption>
                  <thead><tr><th scope="col">Measure</th><th scope="col">Month 1</th><th scope="col">Month 2</th></tr></thead>
                  <tbody><tr><th scope="row">Revenue</th><td>100,000</td><td>120,000</td></tr><tr><th scope="row">Cost</th><td>75,000</td><td>98,000</td></tr></tbody>
                </table>
              </div>
              <p class="sk-secondary">Example values, not actual company data.</p>
            </SkCard>
          </div>
        </SkSection>
      </SkContainer>

      <div class="practice-surface">
        <SkContainer>
          <SkSection heading-id="practice" title="Apply your understanding" description="A flexible practice layout with accessible controls and feedback.">
            <div class="practice-toolbar">
              <SkButton variant="neutral" :pressed="compact" @click="compact = !compact">{{ compact ? 'Compact layout' : 'Comfortable layout' }}</SkButton>
              <SkIconButton name="expand" label="Toggle compact layout" :pressed="compact" @click="compact = !compact" />
            </div>
            <div class="practice-grid" :class="{ 'sk-compact': compact }">
              <SkCard>
                <div class="lesson-art"><SkillorIcon name="play" :size="40" /><span>Illustrative lesson media</span></div>
                <h3>Practice steps</h3>
                <ol><li>Understand the context.</li><li>Review the information.</li><li>Explain your reasoning.</li></ol>
              </SkCard>
              <SkCard>
                <form class="sk-stack" @submit.prevent="submitted = true">
                  <div class="sk-field">
                    <label for="practice-name">Your example response</label>
                    <input id="practice-name" v-model="name" :aria-invalid="invalid || undefined" :aria-describedby="invalid ? 'practice-error' : undefined" />
                    <p v-if="invalid" id="practice-error" class="field-error" role="alert">Enter a response to continue.</p>
                  </div>
                  <SkButton type="submit">Check response</SkButton>
                  <p v-if="submitted && !invalid" role="status">Response accepted for this example.</p>
                </form>
              </SkCard>
            </div>
            <div class="feedback-area">
              <h3>Example feedback states</h3>
              <div class="feedback-actions"><SkButton v-for="state in states" :key="state" variant="neutral" :pressed="feedback === state" @click="feedback = state">{{ state }}</SkButton></div>
              <SkFeedback :state="feedback" :message="message" @retry="feedback = 'success'" />
            </div>
          </SkSection>
        </SkContainer>
      </div>

      <SkDialog ref="dialog" title="Consider the decision" title-id="discussion-title">
        <p>Which information would you need before deciding whether the business should expand?</p>
      </SkDialog>
    </main>

    <footer class="site-footer"><SkContainer><p>Skillor · Design foundation</p><p class="sk-secondary">Illustrative learning experience; final navigation and content follow their approved implementation stages.</p></SkContainer></footer>
  </div>
</template>

<style scoped>
.foundation { overflow-wrap:anywhere; }
.site-header { border-block-end:1px solid var(--sk-border); }
.header-inner { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:var(--sk-space-3); min-block-size:var(--sk-header-height); padding-block:var(--sk-space-2); }
.brand { color:var(--sk-brand); font-size:var(--sk-type-h2); letter-spacing:-.025em; }
.hero-surface { background:var(--sk-surface-warm); }
.hero { display:grid; align-items:center; gap:var(--sk-space-8); padding-block:var(--sk-section-gap); min-inline-size:0; }
.hero-copy { min-inline-size:0; }
.hero-copy h1 { color:var(--sk-heading); margin-block:var(--sk-space-2) var(--sk-space-4); }
.hero-copy p { max-inline-size:58ch; margin-block:0 var(--sk-space-4); }
.hero-art { min-inline-size:0; max-inline-size:28rem; }
.topic-grid { grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr)); }
.selection-summary { margin-block:var(--sk-space-4) 0; color:var(--sk-text-muted); }
.reading-layout,.practice-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:var(--sk-space-6); }
.reading-card > .sk-button { margin-block-start:var(--sk-space-4); }
.reading-card .sk-editorial h2 { margin-block-start:0; color:var(--sk-heading); }
.sk-editorial .sk-secondary { font-family:var(--sk-font-ui); }
.sk-table-scroll { border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); }
.sk-table-scroll table { min-inline-size:19rem; }
.sk-table-scroll caption { text-align:start; padding:var(--sk-space-3); color:var(--sk-text-muted); }
.practice-surface { background:var(--sk-surface); }
.practice-toolbar,.feedback-actions { display:flex; flex-wrap:wrap; gap:var(--sk-space-2); margin-block-end:var(--sk-space-4); }
.practice-grid .sk-card { padding:var(--sk-component-padding,var(--sk-space-6)); }
.lesson-art { display:grid; place-content:center; justify-items:center; text-align:center; aspect-ratio:16/9; gap:var(--sk-space-2); background:var(--sk-surface); color:var(--sk-heading); border-radius:var(--sk-radius-control); }
.field-error { color:var(--sk-error); margin:0; }
.feedback-area { margin-block-start:var(--sk-space-6); }
.site-footer { padding-block:var(--sk-space-6); border-block-start:1px solid var(--sk-border); }
.site-footer p { margin-block:var(--sk-space-2); }
@media(min-width:48rem) { .hero { grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); } }
@media(min-width:64rem) { .reading-layout { grid-template-columns:minmax(0,1.7fr) minmax(0,1fr); } .practice-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:30rem) { .foundation :deep(.sk-card),.foundation :deep(.sk-dialog) { padding:var(--sk-space-4); } }
</style>
