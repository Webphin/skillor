<script setup lang="ts">
import { PhShareNetwork } from '@phosphor-icons/vue'
import type { ClosingCtaContent, ContentDetailProps } from '../../types/ui'
import type { DetailRequest } from '../../types/discovery'
import {contentPath} from '~~/shared/site/navigation'
const props=defineProps<ContentDetailProps>()
const route=useRoute()
const config=useRuntimeConfig()
const account=useState<boolean>('review-account',()=>false)
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
const courseLink=props.lesson&&request.coursePublicId&&request.courseSlug?contentPath('courses',request.coursePublicId,request.courseSlug):null
const {data,error}=await useFetch('/api/v1/discovery-detail',{query:request,timeout:12000,dedupe:'cancel'})
if(error.value)throw createError({statusCode:error.value.statusCode===404?404:503,statusMessage:error.value.statusCode===404?'Page not found':'Content temporarily unavailable'})
const resolved=data.value
if(!resolved)throw createError({statusCode:503,statusMessage:'Content temporarily unavailable'})
if(resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
if(resolved.status==='redirect')await navigateTo(resolved.location,{redirectCode:301})
if(resolved.status==='sign-in')await navigateTo({path:'/sign-in',query:{returnTo:resolved.returnTo}})
// Session status must not block the initial content detail render. Resolve it
// client-side and update gated actions once the real session is known.
const {data:session,error:sessionError,status:sessionStatus}=await useLazyFetch('/api/v1/review-session',{
  key:'review-account-status',server:false,timeout:8000,dedupe:'defer',
})
// Never carry an authenticated UI state forward when the current session
// lookup fails or explicitly reports that the visitor is signed out.
watch([session,sessionError,sessionStatus], ([value,requestError,state]) => {
  if(requestError || state === 'error') account.value = false
  else if(value) account.value = value.signedIn === true
}, {immediate:true})
const shareStatus = ref('')
async function shareArticle() {
  try {
    const url = location.origin + route.path
    if (navigator.share) await navigator.share({title:document.title,url})
    else {
      await navigator.clipboard.writeText(url)
      shareStatus.value = 'Article link copied'
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) shareStatus.value = 'Copy the article URL from the address bar.'
  }
}
function jumpToCourseSection(event: MouseEvent, id: string) {
  if (typeof document === 'undefined') return
  const target = document.getElementById(id)
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({
    block: 'start',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
  if (target instanceof HTMLElement) {
    const hadTabindex = target.hasAttribute('tabindex')
    if (!hadTabindex) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
    if (!hadTabindex) {
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true })
    }
  }
  history.replaceState(history.state, '', '#' + id)
}
const registration=ref('registered' in resolved&&resolved.registered===true)
const registrationPending=ref(false)
const registrationError=ref(false)
async function registerWebinar(){
  if(registrationPending.value||registration.value)return
  registrationPending.value=true;registrationError.value=false
  try{const r=await $fetch('/api/v1/review-webinar-registration',{method:'POST',headers:{'x-skillor-review-action':'1'},body:{publicId:request.publicId}});registration.value=r.registered===true}catch{registrationError.value=true}finally{registrationPending.value=false}
}
const nextSteps = {
  courses: { title: 'Find a learning path that fits your goals.', description: 'Explore other course outlines and choose a subject with learning material that matches your interests.', label: 'Browse courses', to: '/courses' },
  articles: { title: 'Go deeper into the subject.', description: 'Build on the ideas you have explored with structured lessons and practical examples.', label: 'Explore courses', to: '/courses' },
  careers: { title: 'Start developing the skills that matter.', description: 'Explore practical problems to apply your knowledge and learn more about the work involved in different roles.', label: 'Explore projects', to: '/projects' },
  projects: { title: 'Prepare for the practical work.', description: 'Find supporting guides, worksheets and templates that can help you approach your next project.', label: 'Browse resources', to: '/resources' },
  webinars: { title: 'Keep exploring learning sessions.', description: 'Discover other session details and topics that match your interests.', label: 'View other sessions', to: '/webinars' },
  resources: { title: 'Put a resource to practical use.', description: 'Explore a project and use appropriate supporting materials to organise your work.', label: 'Find a project', to: '/projects' },
} as const
const closingContent = computed<ClosingCtaContent>(() => {
  if (resolved.status !== 'found') return nextSteps[props.section]
  if (props.lesson) {
    if ('next' in resolved && resolved.next) return {
      title: 'Ready for your next lesson?',
      description: 'Continue your learning with ' + resolved.next.title + '.',
      label: 'Continue to next lesson',
      to: resolved.next.url,
    }
    if (courseLink) return {
      title: 'Review what you’ve learned.',
      description: 'Return to the course overview to revisit its lessons and consolidate your understanding.',
      label: 'Return to course',
      to: courseLink,
    }
  }
  if (props.section === 'courses' && 'modules' in resolved) {
    const firstLesson = resolved.modules.flatMap(module => module.lessons)[0]
    if (firstLesson) return {
      title: 'Ready to start learning?',
      description: 'Begin with ' + firstLesson.title + ' and work through the course at your own pace.',
      label: 'Start learning',
      to: firstLesson.url,
    }
  }
  if (props.section === 'resources' && 'download' in resolved && resolved.download) return {
    title: 'Take this resource into your own work.',
    description: 'Download the available worksheet and use it to explore the problem in your own context.',
    label: account.value ? 'Download CSV' : 'Sign in to download',
    to: account.value ? '/api/v1/review-download?id=' + request.publicId : '/sign-in?' + new URLSearchParams({ returnTo: route.fullPath }),
  }
  if (props.section === 'webinars' && 'registrationAvailable' in resolved && resolved.registrationAvailable && !registration.value) return {
    title: 'Interested in this session?',
    description: 'Review the session information and its participation requirements before registering.',
    label: 'View registration details',
    to: '#session-participation',
  }
  return nextSteps[props.section]
})
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <div v-if="resolved.status === 'found'">
  <SkContainer :width="lesson?'classroom':section==='articles'||section==='courses'||section==='resources'?'standard':section==='careers'?'reading':'focused'">
    <SkSection :class="{article:section==='articles', 'course-detail':section==='courses'&&!lesson, 'resource-detail':section==='resources'}" heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <template #before-heading>
        <div v-if="section==='articles'" class="detail-breadcrumb"><SkBreadcrumb :items="resolved.breadcrumbs"/></div>
        <p v-if="section==='articles' && 'editorial' in resolved && resolved.editorial?.subjects?.length" class="article-category">{{ resolved.editorial.subjects.join(' · ') }}</p>
      </template>
      <div v-if="section!=='articles'" class="detail-breadcrumb"><SkBreadcrumb :items="resolved.breadcrumbs"/></div>
      <nav v-if="section==='courses'&&!lesson&&'modules' in resolved&&resolved.modules.length" class="course-detail-tabs" aria-label="Course sections">
        <a href="#course-overview" @click="jumpToCourseSection($event,'course-overview')">Overview</a>
        <a href="#curriculum-title" @click="jumpToCourseSection($event,'curriculum-title')">Curriculum</a>
        <a v-if="'hasPractice' in resolved&&resolved.hasPractice" href="#course-practice" @click="jumpToCourseSection($event,'course-practice')">Practice</a>
      </nav>
      <div v-if="section==='articles' && 'editorial' in resolved && resolved.editorial" class="article-meta">
        <span v-if="resolved.editorial.minutes">{{ resolved.editorial.minutes }} min read</span>
        <time v-if="resolved.editorial.date" :datetime="new Date(resolved.editorial.date).toISOString()">{{ new Date(resolved.editorial.date).toLocaleDateString('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}) }}</time>
        <button type="button" class="sk-button sk-button--secondary article-share" @click="shareArticle"><PhShareNetwork :size="19" aria-hidden="true" /> Share article</button>
        <span v-if="shareStatus" role="status">{{ shareStatus }}</span>
      </div>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption reference-caption">Preview learning material</p>
      <div class="detail-content" :class="{'classroom-layout':lesson}"><aside v-if="lesson&&'modules' in resolved&&resolved.modules.length" class="classroom-sidebar"><nav aria-label="Course curriculum"><NuxtLink v-if="courseLink" :to="courseLink">Back to course</NuxtLink><details open><summary>Course curriculum</summary><section v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title"><h2>{{m.title}}</h2><ul><li v-for="item in m.lessons" :key="item.url"><NuxtLink :to="item.url" :aria-current="item.url===route.path?'page':undefined">{{item.title}}</NuxtLink></li></ul></section></details></nav></aside><SkCard class="detail-main">
        <p v-if="'language' in resolved&&(resolved.language||resolved.level||resolved.format)" class="sk-caption">{{[resolved.language,resolved.level,resolved.format].filter(Boolean).join(' · ')}}</p>
        <div v-if="!lesson && 'modules' in resolved && resolved.modules[0]?.lessons[0]" class="sk-cta-actions detail-hero-actions">
          <NuxtLink class="sk-button sk-button--prominent" :to="resolved.modules[0].lessons[0].url">Start learning <SkillorIcon name="arrow" :size="20" /></NuxtLink>
          <a class="sk-button sk-button--secondary" href="#curriculum-title">View course curriculum</a>
        </div>
        <dl v-if="'taxonomy' in resolved && resolved.taxonomy && (resolved.taxonomy.format || resolved.taxonomy.children.length || resolved.taxonomy.tags.length)" class="labels">
          <template v-if="resolved.taxonomy.format"><dt>Article type</dt><dd>{{ resolved.taxonomy.format }}</dd></template>
          <template v-if="resolved.taxonomy.children.length"><dt>Subcategory</dt><dd><div v-for="child in resolved.taxonomy.children" :key="child.parent + '/' + child.name">{{ child.parent }} › {{ child.name }}</div></dd></template>
          <template v-if="resolved.taxonomy.tags.length"><dt>Tags</dt><dd><span v-for="tag in resolved.taxonomy.tags" :key="tag">{{ tag }}</span></dd></template>
        </dl>
        <figure v-if="'illustration' in resolved && (resolved.illustration==='finance'||resolved.illustration==='marketing')" class="reference-illustration"><EducationalIllustration :concept="resolved.illustration"/><figcaption>Illustrative learning diagram</figcaption></figure>
        <div :id="section==='courses'&&!lesson?'course-overview':undefined" :class="{'sk-editorial':section==='articles'}"><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <template v-if="!lesson&&'modules' in resolved&&resolved.modules.length"><h2 id="curriculum-title" class="curriculum-heading">Course curriculum</h2><p class="sk-caption">{{resolved.modules.length}} modules · {{resolved.modules.reduce((count,m)=>count+m.lessons.length,0)}} lessons</p><NuxtLink v-if="resolved.modules[0]?.lessons[0]" class="sk-button" :to="resolved.modules[0].lessons[0].url">Start with the first lesson <SkillorIcon name="arrow" :size="18" /></NuxtLink><details v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title" class="curriculum-module" open><summary>{{m.title}} <span>{{m.lessons.length}} lessons</span></summary><ol><li v-for="item in m.lessons" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ol></details></template>
        <template v-if="!lesson&&'related' in resolved && resolved.related.length"><div class="related-heading"><h2>{{section==='courses'?'Suggested courses':section==='articles'?'Continue exploring':'Related '+section}}</h2><NuxtLink v-if="section==='articles'" to="/articles">All articles <SkillorIcon name="arrow" :size="18" /></NuxtLink></div><div v-if="section==='articles'" class="suggestions">
          <ArticleTile v-for="other in resolved.related" :key="other.url" :item="other" :detail="resolved.suggestions?.[other.url]" />
        </div><ul v-else><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <details v-if="'notesMarkdown' in resolved&&resolved.notesMarkdown" class="learning-practice"><summary>Lesson notes</summary><ReferenceBody :markdown="resolved.notesMarkdown"/></details><section v-if="'hasSolution' in resolved&&resolved.hasSolution" class="learning-practice"><h2>Suggested approach</h2><details v-if="account&&resolved.solutionMarkdown"><summary>Reveal suggested approach</summary><ReferenceBody :markdown="resolved.solutionMarkdown"/></details><NuxtLink v-else class="sk-button sk-button--secondary" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to view suggested approach</NuxtLink></section><template v-if="'hasPractice' in resolved&&resolved.hasPractice"><div :id="section==='courses'&&!lesson?'course-practice':undefined" class="course-practice-anchor"></div><D005Practice v-if="account" :key="request.publicId" :public-id="request.publicId" :questions="resolved.questions"/><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></template>
        <section v-if="section==='webinars'&&'registrationAvailable' in resolved" id="session-participation" class="learning-practice"><h2>{{resolved.cancelled?'Cancelled session':resolved.eventStatus==='previous'?'Previous session':'Participation'}}</h2><p v-if="'startsAt' in resolved&&resolved.startsAt&&resolved.timeZone"><time :datetime="resolved.startsAt">{{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:resolved.timeZone}).format(new Date(resolved.startsAt))}}</time> ({{resolved.timeZone}})</p><p>Preview session only. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">Test registration confirmed. There is no live meeting link for this reference session.</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':'Register for reference session'}}</SkButton><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" class="sk-button sk-button--secondary" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" class="sk-button" :to="resolved.next.url">Next: {{resolved.next.title}} <SkillorIcon name="arrow" :size="18" /></NuxtLink><NuxtLink v-else-if="courseLink" class="sk-button" :to="courseLink">Return to course</NuxtLink></nav>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard></div>
    </SkSection>
  </SkContainer>
  <AppClosingCta :content="closingContent" />
  </div>
</template>
<style scoped>
.labels { display:grid; grid-template-columns:minmax(0,7rem) minmax(0,1fr); gap:.5rem; margin-bottom:1rem; font-size:.9rem }
.labels dt {font-weight:600}
.labels dd {margin:0;display:flex;gap:.5rem;flex-wrap:wrap;overflow-wrap:anywhere}
.article {
  padding-block: 2rem 5rem;
  --reader-sidebar: 15rem;
  --reader-gap: clamp(1.5rem, 3vw, 3rem);
}
.article :deep(.sk-section-heading), .article-meta, .article .reference-caption, .article .labels {
  max-width: var(--sk-container-reading);
  margin-inline: auto;
}
.article :deep(.sk-section-heading) { margin-bottom: 1.3rem; }
.article .detail-breadcrumb { margin-bottom: clamp(1.3rem, 3vw, 2.5rem); }
.article-category {
  color: var(--sk-text-muted);
  font-size: .88rem;
  font-weight: 650;
  margin: 0 0 .65rem !important;
}
.article :deep(h1) {
  font-family: var(--sk-font-editorial);
  font-size: clamp(2.5rem, 4.8vw, 4.1rem);
  line-height: 1.12;
  letter-spacing: -.045em;
  font-weight: 550;
}
.article :deep(.sk-section-heading .sk-secondary) {
  font-size: clamp(1.1rem, 1.6vw, 1.3rem);
  line-height: 1.6;
  margin-top: 1rem;
  max-width: 66ch;
}
.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .6rem 1.2rem;
  color: var(--sk-text-muted);
  margin-bottom: .8rem;
  padding-block: .9rem;
  border-bottom: 1px solid var(--sk-border);
  font-size: .88rem;
}
.article-share { margin-inline-start: auto; border-color: var(--sk-border); font-size: .87rem; }
.article .reference-caption { margin-block: .65rem 1.65rem; }
.article .detail-main { border: 0; box-shadow: none; padding: 0; }
.article .sk-editorial { max-inline-size: none; width: 100%; }
.article .labels {
  background: var(--sk-surface);
  padding: 1rem 1.15rem;
  border-radius: var(--sk-radius-card);
  margin-bottom: 1.75rem;
  grid-template-columns: minmax(0, 6.5rem) minmax(0, 1fr);
}
.article .labels span { background: var(--sk-canvas); border: 1px solid var(--sk-border); }
.article .reference-illustration {
  max-width: var(--sk-container-reading);
  margin-bottom: 1.75rem;
  padding: 0;
}
.article .reference-illustration svg { width: min(100%, 34rem); height: auto; }
.article .reference-illustration figcaption { color: var(--sk-text-muted); }
/* The article introduction spans the entire reading canvas, including the area
   above the optional table-of-contents sidebar. The two-column reading layout
   begins only below the introductory metadata. */
.article :deep(.sk-section-heading),
.article-meta,
.article .reference-caption { max-width:100%; margin-inline:0; }
.article :deep(.sk-section-heading .sk-secondary) { max-width:72ch; }
.article .labels,.article .reference-illustration { max-width:var(--sk-container-reading); }

.article .related-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .75rem;
  border-top: 1px solid var(--sk-border);
  padding-top: 1.6rem;
  margin-top: 3rem;
  margin-bottom: 1rem;
}
.article .related-heading h2 { margin: 0; }
.article .related-heading a { display: inline-flex; align-items: center; gap: .35rem; font-size: .92rem; font-weight: 650; text-decoration: none; }
.labels span { background:var(--sk-surface); border-radius:var(--sk-radius-control); padding:.35rem .75rem; font-size:.88rem; overflow-wrap:anywhere }
.byline { display:flex; gap:1rem; flex-wrap:wrap; color:var(--sk-text-muted) }
.suggestions { display:grid; gap:1rem; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)) }
.detail-breadcrumb { margin-block:0 1.5rem; font-size:.9rem; }
.detail-content { max-inline-size:100%; min-inline-size:0; }
.course-detail-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .25rem clamp(1rem, 3vw, 2rem);
  border-block-end: 1px solid var(--sk-border);
  margin-block: 1rem clamp(1.5rem, 3vw, 2.5rem);
}
.course-detail-tabs a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  color: var(--sk-text-muted);
  text-decoration: none;
  font-size: .94rem;
  font-weight: 600;
  border-block-end: 2px solid transparent;
}
.course-detail-tabs a:hover, .course-detail-tabs a:focus-visible {
  color: var(--sk-text);
  border-block-end-color: currentColor;
}
#course-overview, #curriculum-title, #course-practice {
  scroll-margin-block-start: calc(var(--sk-header-height) + 1.5rem);
}
@media (prefers-reduced-motion: no-preference) {
  .course-detail-tabs a { transition: color 160ms ease, border-color 160ms ease; }
}
.course-detail .detail-main, .resource-detail .detail-main {
  border: 0;
  border-radius: 0;
  background: transparent;
  padding: 0;
}
.course-detail .detail-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .75rem;
  padding-block: clamp(1.25rem, 3vw, 2rem);
  border-block: 1px solid var(--sk-border);
}
.course-detail .curriculum-heading {
  margin-block-start: clamp(2rem, 4vw, 3rem);
}
.course-detail .curriculum-module {
  border-inline: 0;
  border-radius: 0;
  margin-block: 0;
  border-block-start: 1px solid var(--sk-border);
}
.course-detail .curriculum-module summary {
  background: transparent;
  padding-inline: .25rem;
}
.course-detail .curriculum-module ol {
  padding-block: .5rem 1.5rem;
}
.resource-detail .learning-practice {
  border-block-start: 1px solid var(--sk-border);
}
.detail-main { border:1px solid var(--sk-border); border-radius:var(--sk-radius-feature); background:var(--sk-canvas); padding:clamp(1.75rem,4vw,3.25rem); box-shadow:none; }
.detail-main :deep(h2) { font-size:clamp(1.35rem,2.3vw,1.85rem); letter-spacing:-.03em; margin-block:2.5rem 1.25rem; }
.detail-main :deep(p) { line-height:1.75; }
.detail-main li { margin-block:.65rem; }
.reference-illustration {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .75rem;
  max-width: 26rem;
  margin: 0 auto 2rem;
  text-align: center;
}
.reference-illustration svg { display: block; width: 100%; height: auto; aspect-ratio: 12 / 7; flex: 0 0 auto; }
.reference-illustration figcaption {
  margin: 0;
  max-width: 100%;
  font-size: var(--sk-type-secondary);
  line-height: 1.5;
  color: var(--sk-text-muted);
  overflow-wrap: anywhere;
}
.curriculum-heading { border-block-start:1px solid var(--sk-border); padding-block-start:2rem; }
.curriculum-module { border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); margin-block:1rem; overflow:hidden; }
.curriculum-module summary { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.25rem 1.5rem; background:var(--sk-surface); font-weight:650; cursor:pointer; }
.curriculum-module summary span { font-size:.8rem; color:var(--sk-text-muted); font-weight:600; white-space:nowrap; }
.curriculum-module ol { margin:0; padding:1rem 1.5rem 1rem 2.5rem; }
.curriculum-module li a { text-decoration:none; }
.learning-practice,.lesson-navigation { margin-block-start:2rem; border-block-start:1px solid var(--sk-border); padding-block-start:1.5rem; }
.lesson-navigation { display:flex; flex-wrap:wrap; justify-content:space-between; gap:1rem; }
.lesson-navigation a { min-inline-size: 0; }
.detail-hero-actions { margin-block: 1.5rem 2rem; }
.classroom-layout { display:grid; grid-template-columns:minmax(14rem,19rem) minmax(0,1fr); gap:clamp(1.5rem,3vw,3rem); align-items:start; min-inline-size:0; }
.classroom-layout>* { min-inline-size:0; max-inline-size:100%; }
.classroom-sidebar { overflow-wrap:anywhere; padding:1.25rem; background:var(--sk-surface); border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); position:sticky; top:calc(var(--sk-header-height) + 1rem); max-height:calc(100vh - var(--sk-header-height) - 2rem); overflow-y:auto; }
.classroom-sidebar h2 { font-size:1rem; margin-block:1rem .5rem; }
.classroom-sidebar summary { cursor:pointer; font-weight:650; margin-block:1rem; }
.classroom-sidebar ul { padding-inline-start:1.1rem; }
.classroom-sidebar li { margin-block:.5rem; }
.classroom-sidebar a { text-decoration:none; }
.classroom-sidebar a[aria-current=page] { color:var(--sk-action); }
@media(max-width:48rem) { .classroom-layout { grid-template-columns:minmax(0,1fr); } .classroom-sidebar { position:static; max-height:none; } .detail-main { padding:1.25rem; } .article .detail-main { padding:0; } }
@media (max-width: 47.99rem) {
  .article { padding-block: 1rem 2.5rem; }
  .article-meta { gap: .5rem .85rem; }
  .article-share { margin-inline-start: 0; }
  .article .labels { grid-template-columns: minmax(0,1fr); gap:.35rem; }
  .article .labels dd { margin-bottom:.5rem; }
  .article .related-heading { margin-top:1.5rem; }
}

.curriculum-module summary { list-style:none; }
.curriculum-module summary::-webkit-details-marker { display:none; }
.curriculum-module summary::after { content:''; width:.5rem; height:.5rem; flex:none; border-right:1.5px solid currentColor; border-bottom:1.5px solid currentColor; transform:rotate(45deg); transition:transform var(--sk-motion-card) var(--sk-ease); }
.curriculum-module[open] summary::after { transform:rotate(225deg); }
.curriculum-module summary span { margin-inline-start:auto; }
.classroom-sidebar ul { list-style:none; padding:0; margin:.25rem 0 1rem; }
.classroom-sidebar li { margin:0; }
.classroom-sidebar li a { display:block; border-radius:var(--sk-radius-control); padding:.6rem .65rem; }
.classroom-sidebar li a:hover,.classroom-sidebar a[aria-current=page] { background:var(--sk-surface-selected); }
@media(min-width:64rem) and (max-width:79.99rem) { .classroom-sidebar { top:calc(var(--sk-header-height) * 2 + 1rem); max-height:calc(100vh - var(--sk-header-height) * 2 - 2rem); } }
</style>
