<script setup lang="ts">
import { PhNewspaper, PhGraduationCap, PhBriefcase, PhFolderOpen, PhPresentationChart, PhBooks } from '@phosphor-icons/vue'
import { normalizeSearch } from '~~/shared/site/discovery'
import { boundedQuery } from '~~/shared/site/navigation'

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
const story = computed(() => editorial[props.section])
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
  <header class="section-story" :style="{ background: theme.tint }">
    <SkContainer>
      <SkBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: dataSection.label }]" />
      <div class="intro">
        <h1>{{ dataSection.title }}</h1>
        <span :style="{color:theme.accent,background:theme.tint}"><component :is="theme.icon" aria-hidden="true" :size="52" /></span>
        <p>{{ section === 'articles' ? 'Explore business concepts, practical knowledge, emerging ideas and professional perspectives.' : dataSection.description }}</p>
      </div>
    </SkContainer>
  </header>
  <SkContainer class="library" :style="{ '--directory-accent':theme.accent, '--directory-tint':theme.tint }">
    <p v-if="config.public.reviewPublicOnly || config.public.reviewAuth" class="reference-notice">Development reference material<span v-if="section === 'webinars'"> · Simulated sessions</span>.</p>
    <div class="tools">
      <DiscoverySearchField id="section-query" v-model="term" :scope="section" mode="catalogue"
        :label="'Search ' + dataSection.label" :placeholder="'Search ' + dataSection.label.toLowerCase() + '…'" :category="subject" :event-status="eventStatus" @submit="submit" />
      <select id="section-category" v-model="subject" :aria-label="dataSection.label + ' category'" @change="submit">
        <option value="">All categories</option>
        <option v-for="name in [...new Set([...(page?.categories || []), ...(subject ? [subject] : [])])]" :key="name" :value="name">{{ name }}</option>
      </select>
      <select v-if="section === 'webinars'" id="session-status" v-model="eventStatus" aria-label="Session status" @change="submit">
        <option value="">All sessions</option>
        <option value="upcoming">Upcoming</option>
        <option value="previous">Previous</option>
      </select>
    </div>
    <section v-if="featured && status === 'success'">
      <h2>Featured {{ theme.label }}</h2>
      <ArticleTile :item="featured" :detail="page?.directoryDetails[featured.url]" lead />
    </section>
    <div class="heading">
      <h2 id="directory-title">Explore {{ dataSection.label.toLowerCase() }}</h2>
      <select v-if="section === 'articles'" v-model="order" aria-label="Sort articles" @change="submit">
        <option value="">Latest first</option>
        <option value="oldest">Oldest first</option>
        <option value="az">Title A–Z</option>
      </select>
    </div>
    <p v-if="status === 'pending' || status === 'idle'" role="status">Loading content…</p>
    <p v-else-if="!page" role="alert">Content is temporarily unavailable. <button @click="refresh()">Retry</button></p>
    <template v-else>
      <p v-if="request.q || request.category || request.order || request.eventStatus" role="status">
        {{ page.total }} {{ section === 'articles' ? (page.total === 1 ? 'article' : 'articles') : (page.total === 1 ? theme.label : 'results') }}
        <NuxtLink :to="dataSection.path">Clear filters</NuxtLink>
      </p>
      <p v-if="!page.total">{{ request.q || request.category || request.eventStatus ? "No matches. Try another subject or search phrase." : "No published content is available yet." }}</p>
      <div v-else class="catalogue-grid" :class="{ filtered: request.q || request.category }">
        <ArticleTile v-for="item in collection" :key="item.url" :item="item" :detail="page.directoryDetails[item.url]" :compact="Boolean(request.q || request.category)" />
      </div>
      <nav v-if="page.total > page.pageSize" aria-label="Catalogue pages">
        <NuxtLink v-if="page.page > 1" :to="{query:{...route.query,page:page.page-1}}">Previous</NuxtLink>
        Page {{ page.page }} of {{ Math.ceil(page.total / page.pageSize) }}
        <NuxtLink v-if="page.page * page.pageSize < page.total" :to="{query:{...route.query,page:page.page+1}}">Next</NuxtLink>
      </nav>
    </template>
    <section v-if="page?.categories.length && !request.category && !request.q" class="subjects">
      <h2>Browse by subject</h2>
      <nav aria-label="Subjects">
        <NuxtLink v-for="name in page.categories" :key="name" :to="{query:{category:name}}">
          <SkillorIcon name="learning" :size="22" /> {{ name }}
        </NuxtLink>
      </nav>
    </section>
    <aside id="guide-title">
      <h2>{{ story.criteriaTitle }}</h2>
      <p>{{ story.example }}</p>
      <div class="method-grid"><div v-for="criterion in story.criteria" :key="criterion[0]"><h3>{{ criterion[0] }}</h3><p>{{ criterion[1] }}</p></div></div>
      <div class="story-actions">
        <a class="sk-button sk-button--prominent" href="#directory-title">{{ catalogueAction[section] }}</a>
        <a class="sk-button sk-button--secondary" href="#guide-title">How to choose</a>
      </div>
    </aside>
  </SkContainer>
</template>

<style scoped>
.section-story { background:#fffbf5; padding:1rem 0 2.25rem }
.intro { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:.75rem 1rem }
.intro span { grid-area:1/2/3/3; display:grid; place-items:center; width:7rem; aspect-ratio:1; background:#fff2dc; color:#a04b08; border-radius:1rem }
h1,h2,p { margin:0; overflow-wrap:anywhere }
h1 { font-size:clamp(1.45rem,3vw,2.4rem); letter-spacing:-.035em }
p { color:var(--sk-text-muted); line-height:1.6 }
.library { padding-block:1.75rem 4rem }
.tools,.heading,.story-actions,nav { display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap }
.tools { display:grid; grid-template-columns:minmax(0,1fr) minmax(12rem,22%) }
select { min-height:3rem; min-width:0; max-width:100%; border:1px solid var(--sk-border); border-radius:.6rem; padding:.6rem; background:white; color:inherit; font:inherit }
.heading select { border:0; font-size:.94rem }
.heading,section,aside { margin-top:2rem }
h2 { font-size:clamp(1.18rem,2.25vw,1.65rem) }
section h2,.heading,aside h2 { margin-bottom:1.25rem }
.catalogue-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.2rem }
.subjects nav { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)) }
.subjects a { display:flex; gap:.7rem; align-items:center; background:#f7f8fa; padding:1rem; color:inherit; text-decoration:none; border-radius:.75rem; overflow-wrap:anywhere }
.subjects svg { color:var(--directory-accent); flex-shrink:0 }
.reference-notice {font-size:.85rem;margin-bottom:1rem}
.filtered {grid-template-columns:repeat(2,minmax(0,1fr))}
.method-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:1rem}
.method-grid h3 {font-size:1rem;margin:0 0 .5rem}
@media(max-width:47.99rem) { .method-grid,.subjects nav,.filtered {grid-template-columns:minmax(0,1fr)} }
aside { max-width:100% }
.story-actions { justify-content:start; margin-top:1rem }
@media(max-width:60rem) { .catalogue-grid { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(max-width:47.99rem) {
  .catalogue-grid,.tools { grid-template-columns:minmax(0,1fr) }
  .intro { grid-template-columns:minmax(0,1fr) auto; justify-content:start }
  .intro span { grid-area:1/2; width:3.5rem }
  .intro span svg { width:2rem }
  .intro p { grid-column:1/-1 }
  .heading { gap:.25rem }
  .heading select { padding-inline:0 }
}
</style>
