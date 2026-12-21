<script setup lang="ts">
import { PhNewspaper, PhGraduationCap, PhBriefcase, PhFolderOpen, PhPresentationChart, PhBooks, PhArrowRight, PhCheckCircle } from '@phosphor-icons/vue'
import { normalizeSearch } from '~~/shared/site/discovery'
import { boundedQuery } from '~~/shared/site/navigation'
import { sectionGuides } from '~~/shared/site/section-guides'

import type { WebinarStatus } from '../../types/discovery'
import type { SectionDirectoryProps } from '../../types/ui'
import { sectionFor } from '~~/shared/site/navigation'
const props = defineProps<SectionDirectoryProps>()
const dataSection = computed(() => sectionFor(props.section))
const config = useRuntimeConfig()
const appearance = {
  learn: { icon: PhGraduationCap, tint: '#e8f5f3', accent: '#147d80', label: 'course' },
  articles: { icon: PhNewspaper, tint: '#fff3e3', accent: '#b45309', label: 'article' },
  careers: { icon: PhBriefcase, tint: '#f1ecfa', accent: '#7355ad', label: 'career guide' },
  projects: { icon: PhFolderOpen, tint: '#edf5ed', accent: '#39734d', label: 'project' },
  webinars: { icon: PhPresentationChart, tint: '#fbeff3', accent: '#a34b63', label: 'webinar' },
  resources: { icon: PhBooks, tint: '#eaf2ff', accent: '#0054df', label: 'resource' },
} as const
const theme = computed(() => appearance[props.section])
const editorial = {
  "learn": {
    "headline": "Study a subject. Build a skill.",
    "intro": "Courses organise a subject into modules and lessons so you can follow a coherent sequence rather than piece together disconnected information. Start from your current knowledge, work through examples and practise what you learn.",
    "exampleTitle": "What a learning path can look like",
    "example": "In business finance, a useful sequence starts with revenue and expenses, moves to the timing of cash receipts and payments, then applies both to a budget. In customer research, start with the decision, learn to frame neutral questions and interpret the evidence.",
    "criteriaTitle": "Before choosing a course",
    "criteria": [
      [
        "Check the outline",
        "Look for modules that develop the understanding you need, not only a promising title."
      ],
      [
        "Match the starting level",
        "Read the prerequisites and language. Revisit foundations if a topic is unfamiliar."
      ],
      [
        "Make time for practice",
        "Choose a concept you can explain, a problem you can solve or a decision you can justify after studying."
      ]
    ]
  },
  "articles": {
    "headline": "Ideas explained with context and examples.",
    "intro": "Explore business and professional concepts through articles that explain what an idea means, why it matters and how it might apply. Use them to investigate a question, supplement a course or begin exploring an unfamiliar subject.",
    "exampleTitle": "A question worth investigating",
    "example": "A company can report a higher profit while its bank balance falls. Revenue may be recorded before customers pay; cash might leave through expenses or asset purchases. Looking at the two measures together gives a more complete picture than either one alone.",
    "criteriaTitle": "Read critically",
    "criteria": [
      [
        "Find the central question",
        "Identify the concept or claim before getting lost in details."
      ],
      [
        "Examine the evidence",
        "Distinguish an illustrative example from real-world evidence; check assumptions and limits."
      ],
      [
        "Connect it to a decision",
        "Explain what the idea changes about your understanding or what you would investigate next."
      ]
    ]
  },
  "careers": {
    "headline": "Explore careers through the work itself.",
    "intro": "Career exploration starts with the tasks people perform, the problems they solve and the settings in which they work. Compare roles before committing to a specialisation; a job title alone does not describe an entire career.",
    "exampleTitle": "How three business roles differ",
    "example": "A financial analyst might examine profitability and prepare forecasts. A marketing specialist might research customer needs and evaluate a campaign. An operations analyst might measure waiting times and investigate bottlenecks. These are illustrative tasks; responsibilities vary by employer and industry.",
    "criteriaTitle": "Build a career exploration checklist",
    "criteria": [
      [
        "Responsibilities",
        "Which decisions, tasks and deliverables are typical? What would a working day involve?"
      ],
      [
        "Capabilities",
        "What concepts, tools, analytical skills and communication skills support the role?"
      ],
      [
        "Test your interest",
        "Try a representative exercise and investigate current employer requirements before choosing further education."
      ]
    ]
  },
  "projects": {
    "headline": "Work on problems, not just questions.",
    "intro": "Projects connect knowledge to practical work. Start with a problem, make assumptions explicit, compare possible approaches and produce something you can explain: a model, a recommendation, an analysis or another deliverable.",
    "exampleTitle": "An example of a project brief",
    "example": "Imagine a neighbourhood store expecting ₹80,000 in sales and ₹60,000 in monthly costs. Create a simple budget, compare it with a scenario where sales fall by 15%, and explain which costs and cash timings matter most. Your deliverable could be a table and a short decision memo.",
    "criteriaTitle": "What good project work includes",
    "criteria": [
      [
        "A defined problem",
        "State the context, information available, constraints and what a useful result would be."
      ],
      [
        "A reasoned approach",
        "Select a method, explain assumptions and keep calculations or evidence traceable."
      ],
      [
        "A usable outcome",
        "Present the deliverable, describe limitations and recommend what to investigate next."
      ]
    ]
  },
  "webinars": {
    "headline": "Explore learning sessions and workshops.",
    "intro": "Sessions provide a different way to encounter ideas: guided explanation, examples and discussion where the format allows. Review each session’s topic, schedule, format and participation details before deciding whether it is useful for you.",
    "exampleTitle": "How to prepare for a session",
    "example": "For a hypothetical session on customer research, bring one business decision, two things you do not yet know and a question about how to gather evidence. After the session, write down an insight and a next action. Check individual session details for availability; this is not an announcement of a live event.",
    "criteriaTitle": "Make a session useful",
    "criteria": [
      [
        "Before",
        "Check the topic, expected knowledge, time zone and registration details."
      ],
      [
        "During",
        "Capture ideas, examples and questions. Ask for clarification where participation is available."
      ],
      [
        "After",
        "Revisit any available resources, check your understanding and try applying an idea."
      ]
    ]
  },
  "resources": {
    "headline": "Find resources that help you do the work.",
    "intro": "Resources complement learning and practice by giving you formats, prompts and supporting materials. A worksheet can help organise a calculation, a template can help structure a project, and a guide can help clarify an unfamiliar process.",
    "exampleTitle": "Choose a resource for the task",
    "example": "If you need to estimate cash requirements, a worksheet with opening cash, receipts, payments and ending cash can help you track timing. If you need to investigate customers, a research guide may help you form neutral questions and record observations. Use the material as support, not as a replacement for judgement.",
    "criteriaTitle": "Use resources effectively",
    "criteria": [
      [
        "Check the purpose",
        "Choose the resource that addresses your task; check its format and any requirements."
      ],
      [
        "Adapt the material",
        "Replace sample data and assumptions with your own context. Retain the structure that helps."
      ],
      [
        "Review the result",
        "Check calculations, completeness and whether the output answers your original question."
      ]
    ]
  }
} as const
const purpose = {
  learn: {
    what: 'Each course has an overview, a curriculum broken into modules and individual lessons. The course outline lets you understand the sequence before you begin; a lesson is a focused unit of study.',
    result: 'Useful when you want to develop a capability systematically, rather than answer a single question. Work at your own pace and revisit concepts when you need to.',
    guideAction: 'How courses work',
    directory: 'Explore courses',
  },
  articles: {
    what: 'Articles are independent reading experiences, not pieces of a compulsory course. They develop a concept or question through explanation, examples and, where relevant, references, diagrams and further reading.',
    result: 'Useful when you want a clear explanation, a fresh perspective or a starting point for deeper study. Follow the reasoning, check the assumptions and take an idea into your own work.',
    guideAction: 'How to use articles',
    directory: 'Explore articles',
  },
  careers: {
    what: 'Career guides explain professional roles through their responsibilities, working contexts and skills. They help you compare occupations on the basis of actual work rather than job titles or promises.',
    result: 'Useful when you are considering a specialisation, preparing for a career conversation or deciding what to learn next. Treat a guide as a starting point for your own investigation.',
    guideAction: 'How career exploration works',
    directory: 'Explore career guides',
  },
  projects: {
    what: 'Projects give you a realistic task with a context, constraints and a goal. Instead of simply recalling definitions, you choose an approach, work with information and create a deliverable.',
    result: 'Useful when you want to test what you understand and practise making decisions. There may be multiple defensible answers; the value is in your reasoning and how you communicate it.',
    guideAction: 'How projects work',
    directory: 'Explore projects',
  },
  webinars: {
    what: 'Session pages describe the learning topic, format, schedule and participation details where available. Upcoming and previous sessions are distinguished so you know what is actually accessible.',
    result: 'Useful when guided explanations or discussion can help you understand a topic. Check the individual session before planning your time; recordings and registration are not implied.',
    guideAction: 'How sessions work',
    directory: 'Explore sessions',
  },
  resources: {
    what: 'Resources are supporting materials such as worksheets, templates and guides. Each resource has its own purpose and format; its detail page tells you what it is and how to access it.',
    result: 'Useful when you are studying a concept, planning a task or organising evidence. Adapt the material to the problem rather than treating a completed template as the answer.',
    guideAction: 'How to use resources',
    directory: 'Explore resources',
  },
} as const
const story = computed(() => editorial[props.section])
const system = computed(() => purpose[props.section])
const detailedGuide = computed(() => sectionGuides[props.section])
const catalogueAction = {
  learn: 'Browse courses',
  articles: 'Find articles',
  careers: 'Explore career paths',
  projects: 'Find a project',
  webinars: 'View sessions',
  resources: 'Browse resources',
} as const

useHead(() => ({ title: dataSection.value.title + ' | Skillor' }))
const route = useRoute()
const request = computed(() => normalizeSearch(route.query, props.section))
const term = ref(request.value.q)
const subject = ref(request.value.category || '')
const order = ref<string>(request.value.order || '')
const eventStatus = ref<WebinarStatus | ''>(request.value.eventStatus || '')
watch(request, value => {
  term.value = value.q
  subject.value = value.category || ''
  order.value = value.order || ''
  eventStatus.value = value.eventStatus || ''
})
const { data, status, refresh } = await useLazyFetch('/api/v1/discovery', {
  query: request, server: false,
})
const page = computed(() => data.value?.status === 'ready' ? data.value : null)
const featured = computed(() => {
  const filter = request.value
  // Only the editorial article lead or a genuine upcoming session warrants a separate feature.
  // Courses, resources, careers and projects retain their complete catalogue.
  if (props.section !== 'articles' && props.section !== 'webinars') return
  if (filter.q || filter.category || filter.order || filter.eventStatus || filter.page > 1 || !page.value || page.value.total < 2) return
  return props.section === 'webinars'
    ? page.value.items.find(item => page.value?.directoryDetails[item.url]?.eventStatus === 'upcoming' && !page.value?.directoryDetails[item.url]?.cancelled)
    : page.value.items[0]
})
const collection = computed(() => page.value?.items.filter(item => item.url !== featured.value?.url) || [])
function submit() {
  return navigateTo({ path: dataSection.value.path, query: {
    q: boundedQuery(term.value) || undefined,
    category: subject.value || undefined,
    order: order.value || undefined,
    eventStatus: eventStatus.value || undefined,
  } })
}
</script>

<template>
  <div class="section-experience" :style="{ '--directory-accent': theme.accent, '--directory-tint': theme.tint }">
    <header class="section-story">
      <SkContainer>
        <SkBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: dataSection.label }]" />
        <div class="intro">
          <div class="intro-copy">
            <h1>{{ dataSection.title }}</h1>
            <p class="intro-headline">{{ story.headline }}</p>
            <p class="intro-description">{{ story.intro }}</p>
            <div class="story-actions">
              <a class="sk-button sk-button--prominent" href="#directory-title">{{ catalogueAction[section] }} <PhArrowRight :size="20" /></a>
              <a class="sk-button sk-button--secondary" href="#guide-title">{{ system.guideAction }}</a>
            </div>
          </div>
          <aside class="example" :aria-label="story.exampleTitle">
            <div class="example-label"><component :is="theme.icon" aria-hidden="true" :size="24" /> <span>Learning in practice</span></div>
            <h2>{{ story.exampleTitle }}</h2>
            <p>{{ story.example }}</p>
          </aside>
        </div>
      </SkContainer>
    </header>

    <section class="system-guide" aria-labelledby="guide-title">
      <SkContainer>
        <div class="guide-intro">
          <div>
            <h2 id="guide-title">{{ system.guideAction }}</h2>
            <p>{{ system.what }}</p>
          </div>
          <p class="guide-outcome">{{ system.result }}</p>
        </div>
        <h3 class="method-title">{{ story.criteriaTitle }}</h3>
        <div class="method-grid">
          <div v-for="criterion in story.criteria" :key="criterion[0]" class="method">
            <PhCheckCircle :size="24" aria-hidden="true" />
            <div>
              <h4>{{ criterion[0] }}</h4>
              <p>{{ criterion[1] }}</p>
            </div>
          </div>
        </div>
        <a class="guide-read-link" href="#detailed-guide-title">Read the detailed guide <PhArrowRight :size="18" /></a>
      </SkContainer>
    </section>

    <section class="library" aria-labelledby="directory-title">
      <SkContainer>
        <div class="directory-heading">
          <div>
            <h2 id="directory-title">{{ system.directory }}</h2>
            <p>Choose something relevant to your current question or goal.</p>
          </div>
          <p v-if="config.public.reviewPublicOnly || config.public.reviewAuth" class="reference-notice">
            Development reference material<span v-if="section === 'webinars'"> · Simulated sessions</span>
          </p>
        </div>
        <div class="tools">
          <DiscoverySearchField
            id="section-query"
            v-model="term"
            :scope="section"
            mode="catalogue"
            :label="'Search ' + dataSection.label"
            :placeholder="'Search ' + dataSection.label.toLowerCase() + '…'"
            :category="subject"
            :event-status="eventStatus"
            @submit="submit"
          />
          <select id="section-category" v-model="subject" :aria-label="dataSection.label + ' category'" @change="submit">
            <option value="">All categories</option>
            <option v-for="name in [...new Set([...(page?.categories || []), ...(subject ? [subject] : [])])]" :key="name" :value="name">{{ name }}</option>
          </select>
          <select v-if="section === 'webinars'" id="session-status" v-model="eventStatus" aria-label="Session status" @change="submit">
            <option value="">All sessions</option>
            <option value="upcoming">Upcoming</option>
            <option value="previous">Previous</option>
          </select>
          <select v-if="section === 'articles'" v-model="order" aria-label="Sort articles" @change="submit">
            <option value="">Latest first</option>
            <option value="oldest">Oldest first</option>
            <option value="az">Title A–Z</option>
          </select>
        </div>

        <div v-if="page?.categories.length && !request.category && !request.q" class="subjects">
          <span>By subject</span>
          <nav aria-label="Subjects">
            <NuxtLink v-for="name in page.categories" :key="name" :to="{ query: { ...route.query, category: name, page: undefined } }">{{ name }}</NuxtLink>
          </nav>
        </div>

        <div v-if="status === 'pending' || status === 'idle'" class="catalogue-state" role="status">Loading content…</div>
        <div v-else-if="!page" class="catalogue-state" role="alert">
          Content is temporarily unavailable.
          <button type="button" class="sk-button sk-button--secondary" @click="refresh()">Retry</button>
        </div>
        <template v-else>
          <div class="result-heading">
            <p role="status">{{ page.total }} {{ page.total === 1 ? (section === 'articles' ? 'article' : theme.label) : (section === 'articles' ? 'articles' : 'results') }}</p>
            <NuxtLink v-if="request.q || request.category || request.order || request.eventStatus" :to="dataSection.path">Clear filters</NuxtLink>
          </div>
          <section v-if="featured" class="featured" :aria-label="'Featured ' + theme.label">
            <h3>Featured {{ theme.label }}</h3>
            <ArticleTile :item="featured" :detail="page.directoryDetails[featured.url]" lead />
          </section>
          <p v-if="!page.total" class="catalogue-state">{{ request.q || request.category || request.eventStatus ? 'No matches. Try another subject or search phrase.' : 'No published content is available yet.' }}</p>
          <template v-else>
            <h3 v-if="featured" class="collection-heading">More {{ dataSection.label.toLowerCase() === 'learn' ? 'courses' : dataSection.label.toLowerCase() }}</h3>
            <div class="catalogue-grid" :class="{ filtered: request.q || request.category, 'short-row': collection.length < 3 }">
              <ArticleTile v-for="item in collection" :key="item.url" :item="item" :detail="page.directoryDetails[item.url]" :compact="Boolean(request.q || request.category)" />
            </div>
          </template>
          <nav v-if="page.total > page.pageSize" class="pagination" aria-label="Catalogue pages">
            <NuxtLink v-if="page.page > 1" class="sk-button sk-button--secondary" :to="{ query: { ...route.query, page: page.page - 1 } }">Previous</NuxtLink>
            <span>Page {{ page.page }} of {{ Math.ceil(page.total / page.pageSize) }}</span>
            <NuxtLink v-if="page.page * page.pageSize < page.total" class="sk-button sk-button--secondary" :to="{ query: { ...route.query, page: page.page + 1 } }">Next</NuxtLink>
          </nav>
        </template>
      </SkContainer>
    </section>

    <section class="detailed-guide" aria-labelledby="detailed-guide-title">
      <SkContainer>
        <header class="detailed-heading">
          <h2 id="detailed-guide-title">{{ detailedGuide.title }}</h2>
          <p>{{ detailedGuide.lead }}</p>
        </header>
        <div class="guide-layout">
          <nav class="guide-outline" aria-label="Detailed guide contents">
            <h3>In this guide</h3>
            <a v-for="topic in detailedGuide.topics" :key="topic.id" :href="'#guide-' + topic.id">{{ topic.heading }}</a>
            <a class="return-catalogue" href="#directory-title">{{ catalogueAction[section] }} <PhArrowRight :size="16" /></a>
          </nav>
          <div class="detailed-prose">
            <section v-for="topic in detailedGuide.topics" :key="topic.id" :aria-labelledby="'guide-' + topic.id" class="guide-topic">
              <h3 :id="'guide-' + topic.id">{{ topic.heading }}</h3>
              <p v-for="(paragraph, index) in topic.paragraphs" :key="index">{{ paragraph }}</p>
            </section>
          </div>
        </div>
      </SkContainer>
    </section>
  </div>
</template>

<style scoped>
.section-experience {
  min-width: 0;
  overflow-wrap: anywhere;
}
.section-story {
  background: var(--sk-surface);
  padding-block: 1.25rem clamp(2rem, 4vw, 3.5rem);
  border-bottom: 1px solid var(--sk-border);
}
.intro {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
  padding-top: clamp(1.5rem, 3vw, 2.5rem);
}
h1, h2, h3, h4, p { margin: 0; }
h1 {
  font-size: clamp(2.2rem, 4.1vw, 3.5rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -.045em;
  max-width: 21ch;
}
.intro-headline {
  margin-top: .9rem;
  color: var(--directory-accent);
  font-weight: 650;
  font-size: clamp(1.12rem, 1.8vw, 1.45rem);
  line-height: 1.38;
}
p { color: var(--sk-text-muted); line-height: 1.65; }
.intro-description { font-size: 1.08rem; margin-top: .8rem; max-width: 62ch; }
.story-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; margin-top: 1.6rem; }
.story-actions :deep(svg) { flex: none; }
.example {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .85rem;
  padding: clamp(1.4rem, 3vw, 2.3rem);
  border: 1px solid var(--sk-border);
  border-top: 4px solid var(--directory-accent);
  border-radius: var(--sk-radius-feature);
  background: var(--sk-canvas);
  box-shadow: 0 .5rem 2rem rgb(20 44 66 / .04);
}
.example-label { display: flex; align-items: center; gap: .65rem; color: var(--directory-accent); font-weight: 650; font-size: .87rem; }
.example h2 { font-size: clamp(1.4rem, 2.2vw, 1.8rem); line-height: 1.25; letter-spacing: -.025em; }
.example p { font-family: var(--sk-font-editorial); font-size: 1.13rem; line-height: 1.65; color: var(--sk-text); }
.system-guide { padding-block: clamp(2.25rem, 4vw, 3.5rem); }
.system-guide h2, .directory-heading h2 { font-size: clamp(1.65rem, 2.65vw, 2.25rem); letter-spacing: -.035em; line-height: 1.2; }
.guide-intro { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr); gap: clamp(1.5rem, 4vw, 3rem); align-items: start; }
.guide-intro h2 { margin-bottom: .75rem; }
.guide-outcome { border-inline-start: 3px solid var(--directory-accent); padding: .9rem 1.2rem; background: var(--directory-tint); color: var(--sk-text); border-radius: 0 var(--sk-radius-control) var(--sk-radius-control) 0; }
.method-title { margin-top: 1.8rem; margin-bottom: 1rem; font-size: 1.14rem; }
.method-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; }
.method { display: flex; align-items: start; gap: .75rem; border-top: 1px solid var(--sk-border); padding-top: 1.1rem; }
.method svg { flex: none; color: var(--directory-accent); margin-top: .08rem; }
.method h4 { font-size: 1rem; font-weight: 650; margin-bottom: .4rem; }
.method p { font-size: .94rem; }
.library { padding-block: clamp(2.25rem, 4vw, 3.5rem) clamp(3rem, 5vw, 4.5rem); border-top: 1px solid var(--sk-border); background: var(--sk-surface); }
.directory-heading { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: .75rem 1rem; margin-bottom: 1.35rem; }
.directory-heading h2 { margin-bottom: .45rem; }
.reference-notice { font-size: .82rem; font-weight: 500; }
.tools { display: flex; align-items: stretch; flex-wrap: wrap; gap: .75rem; }
.tools :deep(.discovery-field) { flex: 1 1 22rem; max-width: none; }
select { flex: 0 1 auto; min-height: 3.5rem; min-width: 10rem; max-width: 100%; border: 1px solid var(--sk-control-border); border-radius: var(--sk-radius-control); padding-block: .65rem; padding-inline-start: .8rem; background-color: var(--sk-canvas); color: var(--sk-heading); font-size: .92rem; }
.subjects { display: flex; align-items: baseline; flex-wrap: wrap; gap: .6rem 1rem; margin-top: 1.1rem; }
.subjects > span { font-size: .86rem; font-weight: 650; color: var(--sk-text-muted); }
.subjects nav { display: flex; flex-wrap: wrap; gap: .5rem; }
.subjects a { display: inline-flex; align-items: center; min-height: 2.75rem; border: 1px solid var(--sk-border); padding: .35rem .9rem; background: var(--sk-canvas); color: var(--sk-heading); border-radius: 2rem; text-decoration: none; font-size: .9rem; }
.subjects a:hover { border-color: var(--sk-action); color: var(--sk-action); background: var(--sk-surface-selected); }
.result-heading { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .5rem; margin-top: 1.35rem; margin-bottom: 1rem; font-size: .9rem; }
.result-heading a { font-weight: 600; text-decoration: none; }
.featured { margin-bottom: 1.75rem; }
.featured h3, .collection-heading { font-size: 1.15rem; margin-bottom: .9rem; }
.catalogue-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; }
.filtered { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.short-row { grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); }
.catalogue-state { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; background: var(--sk-canvas); border: 1px solid var(--sk-border); border-radius: var(--sk-radius-card); margin-top: 1rem; padding: 1.4rem; color: var(--sk-text-muted); }
.pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1rem; margin-top: 2rem; }

@media (max-width: 63.99rem) {
  .intro { gap: 1.5rem; }
  .catalogue-grid:not(.short-row) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 47.99rem) {
  .intro, .guide-intro, .method-grid, .catalogue-grid, .catalogue-grid:not(.short-row), .filtered { grid-template-columns: minmax(0, 1fr); }
  .intro { gap: 1.4rem; padding-top: 1rem; }
  .intro-description { font-size: 1rem; }
  .example { padding: 1.2rem; }
  .example p { font-size: 1.06rem; }
  .story-actions { margin-top: 1.2rem; align-items: stretch; }
  .story-actions a { flex: 1 1 12rem; }
  .guide-intro { gap: 1rem; }
  .method-grid { gap: .8rem; }
  .method { padding-top: .9rem; }
  .tools :deep(.discovery-field) { flex-basis: 100%; }
  .tools select { flex: 1 1 9rem; min-width: 0; }
}

.guide-read-link {
  display: inline-flex;
  align-items: center;
  gap: .45rem;
  color: var(--sk-action);
  font-weight: 650;
  text-decoration: none;
  margin-top: 1.5rem;
  min-height: 2.75rem;
}
.guide-read-link:hover { color: var(--sk-action-hover); }
.detailed-guide {
  border-top: 1px solid var(--sk-border);
  padding-block: clamp(2.75rem, 5vw, 4.5rem);
}
.detailed-heading { max-width: 52rem; margin-bottom: 2rem; }
.detailed-heading h2 {
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  line-height: 1.2;
  letter-spacing: -.035em;
  margin-bottom: .8rem;
}
.detailed-heading p { font-size: 1.1rem; max-width: 68ch; }
.guide-layout {
  display: grid;
  grid-template-columns: minmax(0, 15rem) minmax(0, var(--sk-container-reading));
  gap: clamp(1.5rem, 4vw, 3.5rem);
  align-items: start;
}
.guide-outline {
  display: grid;
  gap: .25rem;
  min-width: 0;
  padding-inline-start: 1rem;
  border-inline-start: 1px solid var(--sk-border);
}
.guide-outline h3 { font-size: .95rem; margin-bottom: .5rem; }
.guide-outline a {
  display: flex;
  gap: .4rem;
  align-items: center;
  padding: .55rem .65rem;
  color: var(--sk-text-muted);
  font-size: .9rem;
  line-height: 1.45;
  text-decoration: none;
  border-radius: var(--sk-radius-small);
  min-height: 2.75rem;
}
.guide-outline a:hover, .guide-outline a:focus-visible { color: var(--sk-action); background: var(--sk-surface-selected); }
.guide-outline .return-catalogue { color: var(--sk-action); font-weight: 650; margin-top: .6rem; }
.guide-outline svg { flex: none; }
.detailed-prose { min-width: 0; max-width: var(--sk-container-reading); }
.guide-topic + .guide-topic {
  margin-top: 2.4rem;
  padding-top: 2rem;
  border-top: 1px solid var(--sk-border);
}
.guide-topic h3 {
  font-size: clamp(1.35rem, 2vw, 1.75rem);
  letter-spacing: -.025em;
  line-height: 1.3;
  margin-bottom: 1rem;
  scroll-margin-top: .75rem;
}
.guide-topic p {
  font-family: var(--sk-font-editorial);
  font-size: var(--sk-type-reading);
  color: var(--sk-text);
  line-height: 1.8;
}
.guide-topic p + p { margin-top: 1.1em; }
@media (min-width: 64rem) {
  .guide-outline {
    position: sticky;
    top: calc(var(--sk-header-height) + 1.25rem);
    max-height: calc(100dvh - var(--sk-header-height) - 2.5rem);
    overflow: auto;
  }
}
@media (min-width: 64rem) and (max-width: 79.99rem) {
  .guide-outline { top: calc(var(--sk-header-height) * 2 + 1rem); max-height: calc(100dvh - var(--sk-header-height) * 2 - 2rem); }
}
@media (max-width: 63.99rem) {
  .guide-layout { grid-template-columns: minmax(0, 1fr); }
  .guide-outline { background: var(--sk-surface); border: 1px solid var(--sk-border); border-radius: var(--sk-radius-card); padding: .85rem 1rem; }
  .guide-outline h3 { margin-bottom: .15rem; }
  .guide-outline a { padding-inline: .25rem; }
}
</style>
