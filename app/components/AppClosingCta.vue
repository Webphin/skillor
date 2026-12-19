<script setup lang="ts">
import type { ClosingCtaContent, ClosingCtaProps } from '../../types/ui'

const props = defineProps<ClosingCtaProps>()
const route = useRoute()
const error = useError()

const home: ClosingCtaContent = {
  title: 'Your next step starts with learning.',
  description: 'Choose a subject that interests you and build your understanding through structured lessons and practical examples.',
  label: 'Explore courses',
  to: '/learn',
}

const pages: Record<string, ClosingCtaContent> = {
  '/': home,
  '/learn': {
    title: 'Ready to build a new skill?',
    description: 'Find a course that fits your interests, review its curriculum and study at a pace that works for you.',
    label: 'Browse courses',
    to: '#directory-title',
  },
  '/articles': {
    title: 'Follow your curiosity.',
    description: 'Explore clear explanations, thought-provoking business concepts and insights you can put into perspective.',
    label: 'Browse articles',
    to: '#directory-title',
  },
  '/careers': {
    title: 'Find a direction that interests you.',
    description: 'Compare professional roles, discover the responsibilities behind them and identify the skills worth developing.',
    label: 'Explore career paths',
    to: '#directory-title',
  },
  '/projects': {
    title: 'Turn knowledge into practical experience.',
    description: 'Choose a problem, develop your approach and create something that demonstrates your understanding.',
    label: 'Find a project',
    to: '#directory-title',
  },
  '/webinars': {
    title: 'Explore learning beyond the lesson.',
    description: 'Browse available session details and choose topics that complement the knowledge you want to develop.',
    label: 'View sessions',
    to: '#directory-title',
  },
  '/resources': {
    title: 'Find the right tool for your next task.',
    description: 'Explore available guides, templates and worksheets to support your studies and practical work.',
    label: 'Browse resources',
    to: '#directory-title',
  },
  '/search': {
    title: 'Not sure where to begin?',
    description: 'Explore structured learning paths and choose a subject that gives your next search a clearer purpose.',
    label: 'Explore courses',
    to: '/learn',
  },
  '/about': {
    title: 'Make your learning more purposeful.',
    description: 'Discover how structured courses and practical examples can help you develop a deeper understanding of business.',
    label: 'Explore learning',
    to: '/learn',
  },
  '/guidance': {
    title: 'Take the next step in your own direction.',
    description: 'Start by exploring the work, responsibilities and skills associated with different professional roles.',
    label: 'Explore careers',
    to: '/careers',
  },
  '/contact': {
    title: 'Looking for a place to begin?',
    description: 'Use the available learning guidance to clarify your questions and find a suitable starting point.',
    label: 'Explore guidance',
    to: '/guidance',
  },
  '/privacy': {
    title: 'Get to know the platform.',
    description: 'Learn about Skillor’s purpose and the educational experiences available while the final privacy information is being prepared.',
    label: 'About Skillor',
    to: '/about',
  },
  '/terms': {
    title: 'Understand what Skillor offers.',
    description: 'Explore the platform’s educational purpose and learning formats while the final terms are being prepared.',
    label: 'About Skillor',
    to: '/about',
  },
  '/sign-in': {
    title: 'Prefer to explore first?',
    description: 'Browse course overviews and decide what you would like to learn before signing in.',
    label: 'Browse courses',
    to: '/learn',
  },
}

async function recoverHome(){
 await clearError({redirect:'/'})
 if(import.meta.client&&window.location.pathname!=='/')window.location.assign('/')
}

const recovery: ClosingCtaContent = {
  title: 'Let’s get you back on track.',
  description: 'Return to the homepage to find learning, career and practical study destinations.',
  label: 'Return home',
  to: '/',
}

const content = computed(() => error.value
  ? recovery
  : props.content ?? pages[route.path.replace(/\/+$/, '') || '/'] ?? home,
)
</script>

<template>
  <section class="closing-cta" aria-labelledby="closing-cta-title">
    <SkContainer width="focused">
      <div class="closing-cta-content">
        <h2 id="closing-cta-title">{{ content.title }}</h2>
        <p>{{ content.description }}</p>
        <SkButton v-if="error" size="prominent" class="closing-cta-button" @click="recoverHome">
          {{ content.label }} <SkillorIcon name="arrow" :size="20" />
        </SkButton>
        <a v-else-if="content.to.startsWith('#') || content.to.startsWith('/api/')" :href="content.to" class="sk-button sk-button--prominent closing-cta-button">
          {{ content.label }} <SkillorIcon name="arrow" :size="20" />
        </a>
        <NuxtLink v-else :to="content.to" class="sk-button sk-button--prominent closing-cta-button">
          {{ content.label }} <SkillorIcon name="arrow" :size="20" />
        </NuxtLink>
      </div>
    </SkContainer>
  </section>
</template>

<style scoped>
.closing-cta {
  background: var(--sk-surface-selected);
  border-block-start: 1px solid var(--sk-border);
  padding-block: clamp(3.75rem, 7vw, 7rem);
  text-align: center;
}
.closing-cta-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-inline-size: 48rem;
  margin-inline: auto;
  gap: var(--sk-space-6);
}
.closing-cta h2 {
  font-size: clamp(2rem, 4vw, 3.15rem);
  line-height: 1.15;
  letter-spacing: -.04em;
  margin: 0;
  max-inline-size: 34ch;
}
.closing-cta p {
  color: var(--sk-text-muted);
  font-size: clamp(1.05rem, 1.6vw, 1.2rem);
  line-height: 1.7;
  margin: 0;
  max-inline-size: 38rem;
}
.closing-cta-button { padding-inline: clamp(1.5rem, 4vw, 2.5rem); }
.closing-cta-button :deep(svg) { flex-shrink: 0; }
</style>
