<script setup lang="ts">
import { sections } from '~~/shared/site/navigation'

useHead({ title: 'Skillor | Understand Business. Build Practical Skills.' })
const config = useRuntimeConfig()
const { data, status, error, refresh } = await useLazyFetch('/api/v1/discovery', {
  server: false,
  query: { page: 1 },
  key: 'home-discovery',
})
const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const featured = computed(() => {
  if (data.value?.status !== 'ready') return []
  const items = data.value.items
  return sections.flatMap(section => {
    const item = items.find(result => result.type === section.type)
    return item ? [item] : []
  })
})
const destinations = [
  { key: 'learn', cta: 'Browse courses', action: 'Study a subject in depth', detail: 'Follow structured courses, work through lessons and test your understanding.' },
  { key: 'articles', cta: 'Read articles', action: 'Understand an idea', detail: 'Read clear explanations of business concepts, examples and the reasoning behind decisions.' },
  { key: 'careers', cta: 'Explore career paths', action: 'Investigate a career', detail: 'Explore what professionals do, the capabilities they use and ways to test your interest.' },
  { key: 'projects', cta: 'Find a project', action: 'Apply what you know', detail: 'Work through realistic problems and create a practical deliverable.' },
  { key: 'webinars', cta: 'View sessions', action: 'Learn through discussion', detail: 'Explore sessions and workshops; check what each session covers and how to participate.' },
  { key: 'resources', cta: 'Browse resources', action: 'Find tools for your work', detail: 'Use guides, worksheets and templates to organise your thinking.' },
] as const
const subjects = [
  { title: 'Business finance', query: 'Finance', description: 'Understand revenue, costs, profitability, cash flow and the financial implications of everyday decisions.', question: 'Can a profitable company run out of cash?' },
  { title: 'Marketing and customers', query: 'Marketing', description: 'Explore customer needs, segmentation, research and how businesses decide which audiences to serve.', question: 'How do you know whether customers need a new product?' },
  { title: 'Operations and problem-solving', query: 'Operations', description: 'Understand capacity, processes, constraints and the trade-offs behind improving how work gets done.', question: 'Why can one slow step delay an entire business process?' },
] as const
</script>

<template>
  <div class="new-home">
    <section class="home-hero" aria-labelledby="home-heading">
      <SkContainer>
        <div class="hero-grid">
          <div class="hero-copy">
            <h1 id="home-heading">Understand business.<span>Build practical skills.</span></h1>
            <p class="hero-description">Skillor is an independent educational platform for exploring business, developing professional knowledge and putting what you learn into practice. Start with a question, study a subject in depth or explore the work behind a career.</p>
            <div class="hero-actions sk-cta-actions">
              <NuxtLink class="sk-button sk-button--prominent" to="/learn">Explore learning <SkillorIcon name="arrow" :size="20" /></NuxtLink>
              <NuxtLink class="sk-button sk-button--secondary" to="/careers">Explore careers</NuxtLink>
            </div>
          </div>
          <aside class="hero-case" aria-labelledby="case-heading">
            <p class="case-label">Business in practice · Illustrative example</p>
            <h2 id="case-heading">Can profit and cash tell different stories?</h2>
            <p>A business invoices ₹50,000, pays ₹35,000 in expenses and collects only ₹25,000 this month.</p>
            <dl class="case-metrics">
              <div><dt>Accounting profit</dt><dd>₹15,000</dd><span>Revenue minus expenses</span></div>
              <div><dt>Net cash movement</dt><dd>−₹10,000</dd><span>Cash collected minus cash paid</span></div>
            </dl>
            <p class="case-insight">A positive profit does not guarantee enough cash to pay bills. Understanding both can change a business decision.</p>
            <NuxtLink :to="{ path: '/search', query: { q: 'Finance' } }" class="section-link">Explore financial concepts <SkillorIcon name="arrow" :size="18" /></NuxtLink>
          </aside>
        </div>
      </SkContainer>
    </section>

    <section class="home-section" aria-labelledby="destinations-heading">
      <SkContainer>
        <h2 id="destinations-heading">Choose what you want to achieve</h2>
        <p class="section-intro">There is more than one way to learn. Start wherever your current question or goal takes you.</p>
        <nav class="destination-grid" aria-label="Explore Skillor destinations">
          <NuxtLink v-for="destination in destinations" :key="destination.key" :to="'/' + destination.key" class="destination-card">
            <span class="destination-label">{{ sections.find(section => section.key === destination.key)?.label }}</span>
            <h3>{{ destination.action }}</h3>
            <p>{{ destination.detail }}</p>
            <span class="destination-arrow">{{ destination.cta }} <SkillorIcon name="arrow" :size="20" /></span>
          </NuxtLink>
        </nav>
      </SkContainer>
    </section>

    <section class="home-section subject-section" aria-labelledby="subjects-heading">
      <SkContainer>
        <h2 id="subjects-heading">Explore the world of business</h2>
        <p class="section-intro">Different disciplines answer different questions. Start with a topic and discover related courses, articles, careers and practical work where available.</p>
        <div class="subject-grid">
          <article v-for="subject in subjects" :key="subject.query" class="subject-card">
            <h3>{{ subject.title }}</h3>
            <p>{{ subject.description }}</p>
            <p class="subject-question">{{ subject.question }}</p>
            <NuxtLink class="section-link" :to="{ path: '/search', query: { q: subject.query } }">Explore {{ subject.query.toLowerCase() }} <SkillorIcon name="arrow" :size="18" /></NuxtLink>
          </article>
        </div>
      </SkContainer>
    </section>

    <section class="home-section featured-section" aria-labelledby="featured-heading">
      <SkContainer>
        <div class="section-heading">
          <div><h2 id="featured-heading">{{ config.public.reviewPublicOnly || config.public.reviewAuth ? 'Development reference content' : 'Explore available learning material' }}</h2><p class="section-intro">{{ config.public.reviewPublicOnly || config.public.reviewAuth ? 'Illustrative review records, not a production catalogue or live event listing.' : 'Discover available material from across the platform.' }}</p></div>
          <NuxtLink to="/search" class="section-link">Search all content <SkillorIcon name="arrow" :size="18" /></NuxtLink>
        </div>
        <div v-if="loading" class="content-placeholder" aria-busy="true" role="status"><p>Loading available material…</p></div>
        <div v-else-if="error" class="content-placeholder" role="alert"><p>Learning material could not be loaded right now.</p><button type="button" class="sk-button sk-button--secondary" @click="refresh()">Try again</button></div>
        <div v-else-if="featured.length" class="featured-grid">
          <NuxtLink v-for="item in featured" :key="item.url" :to="item.url" class="featured-card">
            <span class="destination-label">{{ item.type }}</span><h3>{{ item.title }}</h3><p>{{ item.summary }}</p><span class="section-link">Explore {{ item.type }} <SkillorIcon name="arrow" :size="16" /></span>
          </NuxtLink>
        </div>
        <p v-else class="content-placeholder">No catalogue material is available here yet. The subject introductions and learning destinations above remain available.</p>
      </SkContainer>
    </section>

    <section class="home-section learning-section" aria-labelledby="learning-heading">
      <SkContainer>
        <div class="learning-grid">
          <div><h2 id="learning-heading">Turn information into understanding</h2><p class="section-intro">Use what you study to develop a capability, rather than simply collecting completed lessons.</p><NuxtLink class="section-link" to="/about">About Skillor <SkillorIcon name="arrow" :size="18" /></NuxtLink></div>
          <dl class="learning-list">
            <div><dt>Start with a question.</dt><dd>What would you like to explain or do better? Choose a topic or a course that addresses it.</dd></div>
            <div><dt>Look at an example.</dt><dd>Identify the information, assumptions and reasoning behind a decision. Articles and resources can support your study.</dd></div>
            <div><dt>Make something of your own.</dt><dd>Try a project, compare your reasoning with another approach and note what you need to revisit.</dd></div>
          </dl>
        </div>
        <div class="sk-cta-panel home-next-step" aria-labelledby="apply-heading">
          <div>
            <h2 id="apply-heading">Put your knowledge to work</h2>
            <p>Choose a practical problem or find a resource to help you develop your own approach.</p>
          </div>
          <div class="sk-cta-actions">
            <NuxtLink class="sk-button sk-button--prominent" to="/projects">Find a project <SkillorIcon name="arrow" :size="20" /></NuxtLink>
            <NuxtLink class="sk-button sk-button--secondary" to="/resources">Browse resources</NuxtLink>
          </div>
        </div>
      </SkContainer>
    </section>
  </div>
</template>

<style scoped>
.new-home { overflow-wrap: anywhere; }
.home-hero { background: var(--sk-surface); padding-block: clamp(3.5rem, 7vw, 6.5rem); }
.hero-grid, .learning-grid { display: grid; gap: clamp(2rem, 5vw, 5rem); align-items: start; }
.hero-copy h1 { font-size: clamp(2.8rem, 5.2vw, 5rem); letter-spacing: -.055em; line-height: 1.08; margin: 0 0 1.5rem; color: var(--sk-heading); max-width: 14ch; }
.hero-copy h1 span { display: block; color: var(--sk-action); }
.hero-description, .section-intro { color: var(--sk-text-muted); line-height: 1.7; max-width: 48rem; font-size: clamp(1.05rem, 1.4vw, 1.2rem); }
.hero-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 2rem; }
.hero-case { background: var(--sk-canvas); border: 1px solid var(--sk-border); border-radius: 1.25rem; padding: clamp(1.5rem, 3.2vw, 2.75rem); }
.case-label, .destination-label { color: var(--sk-action); font-size: .83rem; font-weight: 700; text-transform: capitalize; }
.case-label { margin: 0 0 1rem; }
.hero-case h2 { font-size: clamp(1.8rem, 3vw, 2.5rem); letter-spacing: -.035em; line-height: 1.2; margin: 0 0 1rem; }
.hero-case > p:not(.case-label) { color: var(--sk-text-muted); line-height: 1.65; }
.case-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; padding-block: 1rem; }
.case-metrics > div { background: var(--sk-surface); border-radius: .75rem; padding: 1rem; }
.case-metrics dt { color: var(--sk-text-muted); font-size: .82rem; }
.case-metrics dd { font-weight: 800; font-size: clamp(1.3rem, 2.2vw, 1.9rem); margin: .3rem 0; font-variant-numeric: tabular-nums; letter-spacing: -.03em; }
.case-metrics span { display: block; color: var(--sk-text-muted); font-size: .8rem; line-height: 1.4; }
.case-insight { border-top: 1px solid var(--sk-border); padding-top: 1.25rem; }
.home-section { padding-block: clamp(3.75rem, 6vw, 6rem); }
.home-section h2 { font-size: clamp(1.9rem, 3.3vw, 2.8rem); letter-spacing: -.04em; line-height: 1.18; margin: 0 0 .65rem; }
.section-intro { margin: 0 0 2rem; }
.section-heading { display: flex; justify-content: space-between; align-items: start; gap: 1rem; flex-wrap: wrap; }
.section-link { display: inline-flex; gap: .4rem; align-items: center; font-weight: 700; text-decoration: none; color: var(--sk-action); }
.destination-grid, .subject-grid, .featured-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: clamp(1rem, 2vw, 1.5rem); }
.destination-card, .subject-card, .featured-card { display: flex; flex-direction: column; gap: .65rem; border: 1px solid var(--sk-border); border-radius: 1rem; padding: clamp(1.5rem, 2.5vw, 2rem); background: var(--sk-canvas); color: var(--sk-heading); text-decoration: none; }
.destination-card:hover, .featured-card:hover { border-color: var(--sk-action); }
.destination-card h3, .subject-card h3, .featured-card h3 { font-size: 1.25rem; line-height: 1.3; margin: 0; }
.destination-card p, .subject-card p, .featured-card p { color: var(--sk-text-muted); line-height: 1.65; margin: 0; flex: 1; }
.destination-arrow { align-self: flex-end; color: var(--sk-action); }
.subject-section, .learning-section { background: var(--sk-surface); }
.subject-card .subject-question { color: var(--sk-heading); font-weight: 600; border-top: 1px solid var(--sk-border); padding-block: 1rem .5rem; }
.featured-grid { margin-top: 1rem; }
.featured-card .section-link { margin-top: .7rem; }
.content-placeholder { border: 1px solid var(--sk-border); border-radius: .75rem; background: var(--sk-surface); color: var(--sk-text-muted); min-height: 5rem; padding: 1.5rem; }
.content-placeholder p { margin-top: 0; }
.learning-list { margin: 0; }
.learning-list > div { border-top: 1px solid var(--sk-border); padding: 1.3rem 0; }
.learning-list dt { font-weight: 700; font-size: 1.15rem; color: var(--sk-heading); }
.learning-list dd { color: var(--sk-text-muted); line-height: 1.65; margin: .5rem 0 0; }
@media (min-width: 60rem) {
  .hero-grid { grid-template-columns: 1.05fr 1fr; align-items: center; }
  .learning-grid { grid-template-columns: .8fr 1.2fr; }
  .destination-grid, .subject-grid, .featured-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 25rem) { .case-metrics { grid-template-columns: 1fr; } }
.destination-arrow { display: inline-flex; align-items: center; gap: .45rem; font-weight: 700; }
.destination-arrow svg { flex-shrink: 0; }
.home-next-step { margin-block-start: clamp(2.5rem, 5vw, 4.5rem); }
</style>
