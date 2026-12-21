<script setup lang="ts">
import { PhNewspaper, PhGraduationCap, PhBriefcase, PhFolderOpen, PhPresentationChart, PhBooks } from '@phosphor-icons/vue'
import { sections } from '~~/shared/site/navigation'

useHead({ title: 'Skillor | Understand Business. Build Practical Skills.' })
const config = useRuntimeConfig()
const { data, status, error, refresh } = await useLazyFetch('/api/v1/discovery/featured', {
  server: false,
  key: 'home-discovery',
})
const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const featured = computed(() => data.value?.status === 'ready' ? data.value.items : [])
const destinationStyle = {
  courses: { icon: PhGraduationCap, accent: 'var(--sk-accent-teal)', tint: 'var(--sk-accent-teal-bg)' },
  articles: { icon: PhNewspaper, accent: 'var(--sk-accent-amber)', tint: 'var(--sk-accent-amber-bg)' },
  careers: { icon: PhBriefcase, accent: 'var(--sk-accent-violet)', tint: 'var(--sk-accent-violet-bg)' },
  projects: { icon: PhFolderOpen, accent: 'var(--sk-accent-forest)', tint: 'var(--sk-accent-forest-bg)' },
  webinars: { icon: PhPresentationChart, accent: 'var(--sk-accent-rose)', tint: 'var(--sk-accent-rose-bg)' },
  resources: { icon: PhBooks, accent: 'var(--sk-accent-royal)', tint: 'var(--sk-accent-royal-bg)' },
} as const
const destinations = [
  { key: 'courses', cta: 'Browse courses', action: 'Study a subject in depth', detail: 'Follow structured courses, work through lessons and test your understanding.' },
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
              <NuxtLink class="sk-button sk-button--prominent" to="/courses">Explore courses <SkillorIcon name="arrow" :size="20" /></NuxtLink>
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
          <NuxtLink v-for="destination in destinations" :key="destination.key" :to="'/' + destination.key" class="destination-card" :style="{ '--destination-accent': destinationStyle[destination.key].accent, '--destination-tint': destinationStyle[destination.key].tint }">
            <span class="destination-label"><span class="destination-icon"><component :is="destinationStyle[destination.key].icon" :size="23" aria-hidden="true" /></span>{{ sections.find(section => section.key === destination.key)?.label }}</span>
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
          <ArticleTile v-for="item in featured" :key="item.url" :item="item" />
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
      </SkContainer>
    </section>

    <section class="home-section home-handbook" aria-labelledby="handbook-heading">
      <SkContainer width="focused">
        <header class="handbook-heading">
          <h2 id="handbook-heading">How to make Skillor part of your learning journey</h2>
          <p class="section-intro">Skillor brings together different ways to build knowledge. The starting point depends on the question you want to answer, the skill you want to develop and the work you want to understand.</p>
        </header>
        <div class="handbook-layout">
          <nav class="handbook-nav" aria-label="Learning guide contents">
            <a href="#home-goal">Start with a learning goal</a>
            <a href="#home-foundations">Build understanding from foundations</a>
            <a href="#home-connection">Connect subjects through a business situation</a>
            <a href="#home-practice">Check your understanding through practice</a>
            <a href="#home-next">Choose your own next step</a>
          </nav>
          <div class="handbook-prose">
            <section aria-labelledby="home-goal">
              <h3 id="home-goal">Start with a learning goal</h3>
              <p>Consider a question you would like to answer or something you would like to be able to do. A student preparing for management studies may want to understand the language of business before entering a classroom. Someone exploring a professional role may want to know what work the role involves. A learner who has encountered a difficult concept might need an explanation that makes it concrete.</p>
              <p>These goals call for different kinds of learning. A question about a single idea may be best approached through an article. A subject that requires several foundations can be studied through a structured course. A career guide helps you examine professional work, while practical projects and resources can give you a way to apply what you understand. There is no compulsory route through all these learning systems.</p>
            </section>
            <section aria-labelledby="home-foundations">
              <h3 id="home-foundations">Build understanding from foundations</h3>
              <p>Business concepts are connected to everyday questions. Revenue describes what a business earns from its activities, costs describe what it uses to perform those activities, and cash flow describes the movement of money. A learner does not need to begin with advanced terminology to investigate how these ideas relate. Start with a simple situation, learn the relevant terms, and gradually introduce the additional information that the question requires.</p>
              <p>Previous academic experience can be helpful, but it should not determine whether someone can participate in a learning experience. The same practical example can provide a common foundation for learners from different backgrounds. Those who already understand the basic idea can examine assumptions, alternative methods and more difficult applications. Those encountering it for the first time can revisit the foundations without being excluded from the subject.</p>
            </section>
            <section aria-labelledby="home-connection">
              <h3 id="home-connection">Connect subjects through a business situation</h3>
              <p>Imagine a small business considering whether to introduce a new product. Marketing helps investigate who might want the product and what evidence supports that demand. Finance helps estimate costs, expected revenue and the cash needed to begin. Operations helps consider how the product will be made, delivered and supported. Each discipline answers a different part of the same decision.</p>
              <p>A useful learning exercise is to choose one question from the situation, examine the information provided, then identify which other questions remain. For example, strong customer interest does not establish that the business has sufficient capacity or cash. A recommendation is more reliable when it considers the relevant constraints and makes its assumptions explicit. This is why professional knowledge becomes more useful when concepts are connected to practical decisions.</p>
            </section>
            <section aria-labelledby="home-practice">
              <h3 id="home-practice">Check your understanding through practice</h3>
              <p>After studying a concept, try explaining it to someone without simply repeating the original wording. Reproduce a calculation with different numbers, identify an assumption in a worked example, compare two possible approaches or organise your findings into a small deliverable. A useful outcome might be a short analysis, a clear question for further research, or an improved way of explaining a decision.</p>
              <p>Many professional problems have more than one defensible answer. An answer becomes stronger when its reasoning is clear, evidence is appropriate and limitations are recognised. Practice is an opportunity to discover what needs improvement, not simply a way to accumulate correct answers. Return to a foundation when a difficulty reveals that you have misunderstood an earlier idea.</p>
            </section>
            <section aria-labelledby="home-next">
              <h3 id="home-next">Choose your own next step</h3>
              <p>Explore a course when you want to study systematically, read an article when you have a question, or try a project when you want to put an idea into practice. Use career exploration to learn about the work behind a role, sessions to encounter guided explanations where available, and resources to organise specific tasks. Each section explains its own system and contains independent material.</p>
              <p>You can begin wherever your interest takes you. As you develop understanding, use search and the individual catalogues to find the next relevant learning experience. Skillor's role is educational: it supports deeper understanding and practical reasoning rather than promising a particular qualification, job or business outcome.</p>
            </section>
          </div>
        </div>
      </SkContainer>
    </section>
  </div>
</template>

<style scoped>
.new-home { overflow-wrap: anywhere; }
.home-hero { background: var(--sk-surface); border-bottom:1px solid var(--sk-border); padding-block: clamp(2.75rem, 5vw, 4.75rem); }
.hero-grid, .learning-grid { display: grid; gap: clamp(2rem, 5vw, 5rem); align-items: start; }
.hero-copy h1 { font-size: clamp(2.55rem, 4.6vw, 4.15rem); letter-spacing: -.055em; line-height: 1.08; margin: 0 0 1.5rem; color: var(--sk-heading); max-width: 17ch; }
.hero-copy h1 span { display: block; color: var(--sk-action); }
.hero-description, .section-intro { color: var(--sk-text-muted); line-height: 1.7; max-width: 48rem; font-size: clamp(1.05rem, 1.4vw, 1.2rem); }
.hero-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 2rem; }
.hero-case { background: var(--sk-canvas); border: 1px solid var(--sk-border); border-top: 4px solid var(--sk-accent-teal); border-radius: var(--sk-radius-feature); padding: clamp(1.35rem, 2.8vw, 2.3rem); box-shadow: 0 .5rem 2rem rgb(20 44 66 / .04); }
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
.home-section { padding-block: clamp(2.5rem, 4.5vw, 4rem); }
.home-section h2 { font-size: clamp(1.7rem, 2.65vw, 2.25rem); letter-spacing: -.04em; line-height: 1.18; margin: 0 0 .65rem; }
.section-intro { margin: 0 0 2rem; }
.section-heading { display: flex; justify-content: space-between; align-items: start; gap: 1rem; flex-wrap: wrap; }
.section-link { display: inline-flex; gap: .4rem; align-items: center; font-weight: 700; text-decoration: none; color: var(--sk-action); }
.destination-grid, .subject-grid, .featured-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: clamp(1rem, 2vw, 1.5rem); }
.destination-card, .subject-card, .featured-card { display: flex; flex-direction: column; gap: .65rem; border: 1px solid var(--sk-border); border-radius: var(--sk-radius-card); padding: clamp(1.2rem, 2vw, 1.6rem); background: var(--sk-canvas); color: var(--sk-heading); text-decoration: none; }
.destination-card:hover, .featured-card:hover { border-color: var(--sk-action); box-shadow: 0 .4rem 1.15rem rgb(20 44 66 / .09); }
.destination-card h3, .subject-card h3, .featured-card h3 { font-size: 1.25rem; line-height: 1.3; margin: 0; }
.destination-card p, .subject-card p, .featured-card p { color: var(--sk-text-muted); line-height: 1.65; margin: 0; flex: 1; }
.destination-label { display: flex; align-items: center; gap: .65rem; font-size: .9rem; color: var(--destination-accent); }
.destination-icon { display: grid; place-items: center; width: 2.65rem; height: 2.65rem; color: var(--destination-accent); background: var(--destination-tint); border-radius: .55rem; flex: none; }
.destination-arrow { align-self: stretch; justify-content: space-between; color: var(--sk-action); border-top:1px solid var(--sk-border); padding-top:.85rem; margin-top:.3rem; font-size:.92rem; }
.subject-section, .learning-section { background: var(--sk-surface); border-block:1px solid var(--sk-border); }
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
@media (max-width: 25rem) { .case-metrics { grid-template-columns: 1fr; } .hero-actions a { flex: 1 1 100%; } }
.destination-arrow { display: inline-flex; align-items: center; gap: .45rem; font-weight: 700; }
.destination-arrow svg { flex-shrink: 0; }

.home-handbook { background: var(--sk-canvas); }
.handbook-heading { margin-bottom: 1.5rem; }
.handbook-layout { display: grid; grid-template-columns: minmax(0, 13rem) minmax(0, 1fr); gap: 2rem; align-items: start; }
.handbook-nav { display: grid; gap: .2rem; border-inline-start: 1px solid var(--sk-border); padding-inline-start: .8rem; }
.handbook-nav a { display: block; padding: .6rem .5rem; color: var(--sk-text-muted); font-size: .9rem; text-decoration: none; line-height: 1.45; min-height: 2.75rem; }
.handbook-nav a:hover { color: var(--sk-action); background: var(--sk-surface-selected); }
.handbook-prose { min-width: 0; max-width: var(--sk-container-reading); }
.handbook-prose section + section { border-top: 1px solid var(--sk-border); margin-top: 2rem; padding-top: 1.75rem; }
.handbook-prose h3 { margin: 0 0 .9rem; font-size: clamp(1.3rem, 2vw, 1.65rem); line-height: 1.3; letter-spacing: -.025em; }
.handbook-prose p { font-family: var(--sk-font-editorial); font-size: var(--sk-type-reading); line-height: 1.8; margin: 0 0 1em; color: var(--sk-text); }
@media (min-width: 64rem) { .handbook-nav { position: sticky; top: calc(var(--sk-header-height) + 1.25rem); } }
@media (min-width: 64rem) and (max-width: 79.99rem) { .handbook-nav { top: calc(var(--sk-header-height) * 2 + 1rem); } }
@media (max-width: 63.99rem) { .handbook-layout { grid-template-columns: minmax(0, 1fr); gap: 1.5rem; } .handbook-nav { background: var(--sk-surface); border: 1px solid var(--sk-border); border-radius: var(--sk-radius-card); padding: .75rem; } }
</style>
