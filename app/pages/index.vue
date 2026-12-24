<script setup lang="ts">
import { PhNewspaper, PhGraduationCap, PhBriefcase, PhFolderOpen, PhPresentationChart, PhBooks } from '@phosphor-icons/vue'
import { sections } from '~~/shared/site/navigation'

useHead({ title: 'Skillor | Understand Business. Build Practical Skills.' })
const config = useRuntimeConfig()
const { data, status, error, refresh } = await useLazyFetch('/api/v1/discovery/featured', {
  server: false,
  key: 'home-discovery',
  timeout: 12000,
  dedupe: 'cancel',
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
const handbookContents = [
  { id: 'home-goal', label: 'Start with a learning goal' },
  { id: 'home-foundations', label: 'Build understanding from foundations' },
  { id: 'home-connection', label: 'Connect subjects through a business situation' },
  { id: 'home-practice', label: 'Check your understanding through practice' },
  { id: 'home-next', label: 'Choose your own next step' },
] as const
const handbookCurrent = useSectionProgress(() => handbookContents.map(item => item.id))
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
          <div><h2 id="featured-heading">{{ config.public.reviewPublicOnly || config.public.reviewAuth ? 'Preview learning material' : 'Explore available learning material' }}</h2><p class="section-intro">{{ config.public.reviewPublicOnly || config.public.reviewAuth ? 'Illustrative review records, not a production catalogue or live event listing.' : 'Discover available material from across the platform.' }}</p></div>
          <NuxtLink to="/search" class="section-link">Search all content <SkillorIcon name="arrow" :size="18" /></NuxtLink>
        </div>
        <div v-if="loading" class="featured-loading" role="status" aria-live="polite" aria-label="Loading featured learning material"><p>Finding featured learning material… Explore the learning destinations above while results load.</p><div class="featured-preview" aria-hidden="true"><div v-for="n in 3" :key="n" class="featured-preview-tile"><span class="featured-preview-image"></span><span class="featured-preview-line"></span><span class="featured-preview-line short"></span></div></div></div>
        <div v-else-if="error || data?.status === 'unavailable'" class="content-placeholder" role="alert"><p>Learning material could not be loaded right now.</p><button type="button" class="sk-button sk-button--secondary" @click="refresh()">Try again</button></div>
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
          <nav class="handbook-nav sk-section-nav" aria-label="Learning guide contents">
            <a v-for="item in handbookContents" :key="item.id" :href="'#' + item.id"
              :aria-current="handbookCurrent === item.id ? 'location' : undefined">{{ item.label }}</a>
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
.new-home { min-width:0; overflow-wrap:anywhere; }
.home-hero { background:var(--sk-surface-warm); padding-block:clamp(3.5rem,7vw,7rem); }
.hero-grid,.learning-grid { display:grid; gap:clamp(2rem,6vw,6rem); align-items:start; }
.hero-copy h1 { font-family:var(--sk-font-editorial); font-size:clamp(2.75rem,5.7vw,5.4rem); font-weight:550; letter-spacing:-.055em; line-height:1.03; margin:0 0 1.6rem; max-width:15ch; }
.hero-copy h1 span { display:block; color:var(--sk-action); }
.hero-description,.section-intro { font-size:clamp(1rem,1.2vw,1.125rem); color:var(--sk-text-muted); line-height:1.75; max-width:65ch; }
.hero-actions { margin-top:2rem; }
.hero-case { display:flex; flex-direction:column; gap:1rem; background:var(--sk-canvas); border-radius:var(--sk-radius-feature); padding:clamp(1.4rem,3vw,2.6rem); border:1px solid var(--sk-border); box-shadow:var(--sk-shadow-raised); }
.case-label { margin:0; font-size:.8rem; color:var(--sk-text-muted); font-weight:600; }
.hero-case h2 { font-family:var(--sk-font-editorial); font-weight:600; font-size:clamp(1.65rem,2.8vw,2.35rem); line-height:1.17; letter-spacing:-.035em; margin:0; }
.hero-case > p:not(.case-label) { color:var(--sk-text-muted); margin:0; }
.case-metrics { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1px; margin:.4rem 0; border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); overflow:hidden; background:var(--sk-border); }
.case-metrics > div { background:var(--sk-surface); padding:clamp(.8rem,2vw,1.25rem); min-width:0; }
.case-metrics dt,.case-metrics span { color:var(--sk-text-muted); font-size:.78rem; line-height:1.45; }
.case-metrics dd { margin:.35rem 0; font-size:clamp(1.3rem,2.2vw,1.9rem); font-weight:650; letter-spacing:-.04em; color:var(--sk-heading); font-variant-numeric:tabular-nums; }
.case-insight { border-top:1px solid var(--sk-border); padding-top:1rem; }
.home-section { padding-block:clamp(3.25rem,6vw,5.5rem); }
.home-section h2 { margin:0 0 .75rem; font-size:clamp(1.9rem,3vw,2.7rem); line-height:1.15; font-weight:650; letter-spacing:-.045em; }
.section-intro { margin:0 0 2rem; }
.section-heading { display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:1rem; }
.section-link,.destination-arrow { display:inline-flex; align-items:center; gap:.45rem; color:var(--sk-action); font-weight:600; text-decoration:none; }
.section-link svg,.destination-arrow svg { flex:none; transition:transform var(--sk-motion-card) var(--sk-ease); }
.section-link:hover svg,.destination-card:hover .destination-arrow svg { transform:translateX(3px); }
.destination-grid,.subject-grid,.featured-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr)); gap:clamp(1rem,2vw,1.6rem); }
.destination-card,.subject-card,.featured-card { display:flex; flex-direction:column; gap:.8rem; padding:clamp(1.2rem,2.3vw,1.8rem); border:1px solid var(--sk-border); background:var(--sk-canvas); color:var(--sk-heading); border-radius:var(--sk-radius-card); text-decoration:none; min-width:0; }
.destination-card,.featured-card { transition:border-color var(--sk-motion-card),box-shadow var(--sk-motion-card),transform var(--sk-motion-card) var(--sk-ease); }
.destination-card:hover,.featured-card:hover { border-color:var(--sk-action); box-shadow:var(--sk-shadow-raised); transform:translateY(-3px); }
.destination-label { display:flex; align-items:center; gap:.8rem; font-size:.85rem; font-weight:600; color:var(--sk-text-muted); }
.destination-icon { display:grid; place-items:center; width:3rem; height:3rem; flex:none; border-radius:var(--sk-radius-control); color:var(--destination-accent); background:var(--destination-tint); }
.destination-card h3,.subject-card h3,.featured-card h3 { margin:0; font-size:1.25rem; line-height:1.3; letter-spacing:-.025em; }
.destination-card p,.subject-card p,.featured-card p { margin:0; color:var(--sk-text-muted); line-height:1.6; }
.destination-arrow { margin-top:auto; padding-top:.6rem; }
.subject-section { background:var(--sk-surface); }
.subject-card { border:0; border-top:2px solid var(--sk-border); border-radius:0; background:transparent; padding-inline:0; }
.subject-card .subject-question { color:var(--sk-heading); font-family:var(--sk-font-editorial); font-size:1.13rem; line-height:1.5; }
.subject-card .section-link { margin-top:auto; }
.featured-grid { margin-top:.5rem; }
.content-placeholder { border:1px solid var(--sk-border); background:var(--sk-surface); color:var(--sk-text-muted); border-radius:var(--sk-radius-card); padding:1.5rem; }
.content-placeholder p { margin-top:0; }
.learning-section { color:var(--sk-heading); background:var(--sk-surface-warm); }
.learning-list { margin:0; display:grid; gap:.85rem; }
.learning-list > div { padding:1.25rem 1.4rem; background:var(--sk-canvas); border-radius:var(--sk-radius-control); border:1px solid var(--sk-border); }
.learning-list dt { color:var(--sk-heading); font-size:1.1rem; font-weight:650; }
.learning-list dd { margin:.35rem 0 0; color:var(--sk-text-muted); }
.handbook-heading { margin-bottom:2.5rem; }
.handbook-layout { display:grid; grid-template-columns:minmax(0,13.5rem) minmax(0,1fr); gap:clamp(1.5rem,4vw,3.5rem); align-items:start; }
.handbook-nav { display:grid; gap:.25rem; padding:.65rem; background:var(--sk-surface); border-radius:var(--sk-radius-card); }
.handbook-nav a { padding:.75rem .85rem; color:var(--sk-text-muted); line-height:1.45; text-decoration:none; font-size:.88rem; min-height:44px; border-radius:var(--sk-radius-control); }
.handbook-nav a:not([aria-current]):hover { background:var(--sk-canvas); color:var(--sk-action); }
.handbook-prose { min-width:0; max-width:var(--sk-container-reading); }
.handbook-prose section + section { margin-top:2.8rem; }
.handbook-prose h3 { margin:0 0 1rem; font-size:clamp(1.4rem,2.3vw,1.85rem); letter-spacing:-.025em; line-height:1.25; }
.handbook-prose p { font-family:var(--sk-font-editorial); font-size:var(--sk-type-reading); line-height:1.85; margin:0 0 1em; }
@media(min-width:60rem) { .hero-grid { grid-template-columns:1.05fr .95fr; align-items:center; } .learning-grid { grid-template-columns:.85fr 1.15fr; } .destination-grid,.subject-grid,.featured-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(min-width:64rem) { .handbook-nav { position:sticky; top:calc(var(--sk-header-height) + 1.5rem); max-height:calc(100dvh - var(--sk-header-height) - 3rem); overflow:auto; } }
@media(min-width:64rem) and (max-width:79.99rem) { .handbook-nav { top:calc(var(--sk-header-height) * 2 + 1rem); max-height:calc(100dvh - var(--sk-header-height) * 2 - 2rem); } }
@media(max-width:63.99rem) { .handbook-layout { grid-template-columns:1fr; } }
@media(max-width:25rem) { .case-metrics { grid-template-columns:1fr; } .hero-actions a { flex:1 1 100%; } }
</style>

<style scoped>
.featured-loading{padding-block:1.25rem;color:var(--sk-text-muted)}
.featured-loading>p{margin:0 0 1rem;line-height:1.6}
.featured-preview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(1rem,2vw,1.6rem)}
.featured-preview-tile{display:flex;flex-direction:column;gap:.8rem;padding:1rem;background:var(--sk-canvas);border-radius:var(--sk-radius-card)}
.featured-preview-image{display:block;aspect-ratio:16/9;background:var(--sk-surface-warm);border-radius:var(--sk-radius-control)}
.featured-preview-line{display:block;width:80%;height:.75rem;border-radius:1rem;background:var(--sk-surface-warm)}
.featured-preview-line.short{width:52%}
@media(max-width:700px){.featured-preview{grid-template-columns:minmax(0,1fr)}.featured-preview-tile:nth-child(n+2){display:none}}
</style>
