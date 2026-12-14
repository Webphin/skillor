<script setup lang="ts">
import type { DetailRequest } from '~~/shared/site/discovery'
import type { SectionKey } from '~~/shared/site/navigation'
const props=defineProps<{section:SectionKey;lesson?:boolean}>()
const route=useRoute()
const config=useRuntimeConfig()
const account=useState<boolean>('review-account',()=>false)
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
const {data}=await useFetch('/api/v1/discovery-detail',{query:request})
const resolved=data.value
if(!resolved||resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
if(resolved.status==='redirect')await navigateTo(resolved.location,{redirectCode:301})
if(resolved.status==='sign-in')await navigateTo({path:'/sign-in',query:{returnTo:resolved.returnTo}})
const {data:session}=await useFetch('/api/v1/review-session',{key:'review-account-status'})
if(session.value)account.value=session.value.signedIn
const registration=ref('registered' in resolved&&resolved.registered===true)
const registrationPending=ref(false)
const registrationError=ref(false)
async function registerWebinar(){
  if(registrationPending.value||registration.value)return
  registrationPending.value=true;registrationError.value=false
  try{const r=await $fetch('/api/v1/review-webinar-registration',{method:'POST',headers:{'x-skillor-review-action':'1'},body:{publicId:request.publicId}});registration.value=r.registered===true}catch{registrationError.value=true}finally{registrationPending.value=false}
}
const panel=ref<'overview'|'notes'|'practice'>('overview')
const showSolution=ref(false)
const courseBack=computed(()=>request.coursePublicId?'/learn/'+request.coursePublicId+'/'+request.courseSlug:'/learn')
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'" :width="lesson?'classroom':'focused'">
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <SkBreadcrumb :items="resolved.breadcrumbs"/>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption">Development reference content</p>
      <NuxtLink v-if="lesson" :to="courseBack" class="back-link">Back to course</NuxtLink>
      <div :class="{'classroom-layout':lesson}">
        <aside v-if="lesson&&'modules' in resolved&&resolved.modules.length" class="classroom-curriculum"><details open><summary>Course curriculum</summary><section v-for="m in resolved.modules" :key="m.key"><h3>{{m.title}}</h3><ol><li v-for="item in m.lessons" :key="item.url"><NuxtLink :to="item.url" :aria-current="item.url===resolved.metadata.url?'page':undefined">{{item.title}}</NuxtLink></li></ol></section></details></aside>
      <SkCard class="detail-content">
        <figure v-if="'illustration' in resolved && (resolved.illustration==='finance'||resolved.illustration==='marketing')" class="reference-illustration"><EducationalIllustration :concept="resolved.illustration"/><figcaption>Illustrative learning diagram</figcaption></figure>
        <nav v-if="lesson&&'notes' in resolved&&(resolved.notes||resolved.hasPractice)" aria-label="Lesson sections" class="lesson-panels"><button type="button" :aria-pressed="panel==='overview'" @click="panel='overview'">Overview</button><button v-if="resolved.notes" type="button" :aria-pressed="panel==='notes'" @click="panel='notes'">Notes</button><button v-if="resolved.hasPractice" type="button" :aria-pressed="panel==='practice'" @click="panel='practice'">Practice</button></nav>
        <div v-if="!lesson||panel==='overview'" :class="{'sk-editorial':section==='articles'}"><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :public-id="request.publicId" :media="'attachments' in resolved?resolved.attachments:[]" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <template v-if="!lesson&&'modules' in resolved&&resolved.modules.length"><div class="course-start"><p>{{resolved.modules.length}} modules · {{resolved.modules.reduce((n,m)=>n+m.lessons.length,0)}} lessons</p><NuxtLink v-if="resolved.modules[0]?.lessons[0]" class="sk-button" :to="resolved.modules[0].lessons[0].url">Start learning</NuxtLink></div><h2>Course curriculum</h2><details v-for="m in resolved.modules" :key="m.key" open class="course-module"><summary>{{m.title}}</summary><ol><li v-for="item in m.lessons" :key="item.url"><NuxtLink :to="item.url">{{item.title}}</NuxtLink></li></ol></details></template>
        <ReferenceBody v-if="lesson&&panel==='notes'&&'notes' in resolved&&resolved.notes" :markdown="resolved.notes" :public-id="request.publicId" :media="resolved.attachments" id-prefix="notes-"/>
        <section v-if="lesson&&panel==='practice'&&'hasPractice' in resolved&&resolved.hasPractice" class="learning-practice"><h2>Practise your understanding</h2><LessonPractice v-if="account&&resolved.practice.length" :groups="resolved.practice" :request="request"/><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></section>
        <section v-if="section==='projects'&&'solution' in resolved&&resolved.solution" class="learning-practice"><SkButton variant="secondary" :aria-expanded="showSolution" @click="showSolution=!showSolution">{{showSolution?'Hide suggested approach':'Reveal suggested approach'}}</SkButton><ReferenceBody v-if="showSolution" :markdown="resolved.solution" :public-id="request.publicId" :media="resolved.attachments" id-prefix="solution-"/></section>
        <template v-if="!lesson&&'related' in resolved&&resolved.related.length"><h2>{{section==='learn'?'Suggested courses':section==='articles'?'Suggested reads':'Related '+section}}</h2><ul><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <section v-if="section==='webinars'&&'eventInfo' in resolved&&resolved.eventInfo" class="learning-practice"><h2>Session information</h2><p><strong>{{resolved.eventInfo.label}}</strong></p><p><time :datetime="resolved.eventInfo.startAt">{{new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:resolved.eventInfo.timeZone}).format(new Date(resolved.eventInfo.startAt))}}</time> · {{resolved.eventInfo.timeZone}}</p><p v-if="resolved.eventInfo.reference">Illustrative development session. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">{{resolved.eventInfo.reference?'Test registration confirmed.':'Registration confirmed.'}}</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':resolved.eventInfo.reference?'Register for reference session':'Register for webinar'}}</SkButton><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template><a v-if="resolved.canJoin" class="sk-button" :href="'/api/v1/review-webinar-link?id='+request.publicId+'&slug='+request.slug+'&kind=meeting'">Join session</a><template v-if="resolved.hasRecording"><a v-if="account" class="sk-button" :href="'/api/v1/review-webinar-link?id='+request.publicId+'&slug='+request.slug+'&kind=recording'">Watch recording</a><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to watch recording</NuxtLink></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" :to="resolved.next.url">Next: {{resolved.next.title}}</NuxtLink></nav>
        <NuxtLink v-if="section==='articles'" to="/guidance">Need guidance?</NuxtLink>
        <section v-if="'attachments' in resolved&&resolved.attachments.length" class="learning-practice"><h2>Supporting files</h2><div v-for="asset in resolved.attachments" :key="asset.key" class="attachment"><p><strong>{{asset.title}}</strong><br/><small>{{asset.filename.split('.').at(-1)?.toUpperCase()}} · {{Math.max(1,Math.ceil(asset.size/1024))}} KB</small></p><a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId+'&asset='+asset.key">Download <SkillorIcon name="download" :size="20"/></a><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink></div></section>
      </SkCard>
      </div>
      <NuxtLink class="back-link" :to="'/'+section">Back to {{section==='learn'?'Learn':section}}</NuxtLink>
    </SkSection>
  </SkContainer>
</template>
<style scoped>.back-link{display:inline-flex;margin-block-start:var(--sk-space-4)}li{margin-block:var(--sk-space-2)}.reference-illustration{max-width:26rem;margin:0 auto var(--sk-space-6);text-align:center}.reference-illustration figcaption{font-size:var(--sk-type-secondary);color:var(--sk-text-muted)}.learning-practice,.lesson-navigation{margin-block-start:var(--sk-space-6);border-block-start:1px solid var(--sk-border);padding-block-start:var(--sk-space-4)}.lesson-navigation{display:flex;flex-wrap:wrap;gap:var(--sk-space-4)}.learning-practice textarea{width:100%;max-width:100%;font:inherit;padding:var(--sk-space-3);border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}.classroom-layout{display:grid;grid-template-columns:minmax(14rem,20rem) minmax(0,1fr);gap:var(--sk-space-6);align-items:start}.detail-content{min-width:0}.classroom-curriculum{padding:var(--sk-space-4);border:1px solid var(--sk-border);border-radius:var(--sk-radius-card);background:var(--sk-surface)}.classroom-curriculum summary,.course-module summary{cursor:pointer;font-weight:600;color:var(--sk-heading);padding:var(--sk-space-2)}.classroom-curriculum h3{font-size:1rem}.classroom-curriculum a[aria-current="page"]{font-weight:600;background:var(--sk-accent-teal-bg);padding:.25rem;box-decoration-break:clone}.lesson-panels{display:flex;flex-wrap:wrap;gap:var(--sk-space-2);margin-block-end:var(--sk-space-6)}.lesson-panels button{font:inherit;padding:.6rem .9rem;color:var(--sk-brand);background:var(--sk-canvas);border:1px solid var(--sk-border);border-radius:var(--sk-radius-control);cursor:pointer}.lesson-panels button[aria-pressed="true"]{background:var(--sk-surface-selected);border-color:var(--sk-action);font-weight:600}.course-module{border-block-start:1px solid var(--sk-border);padding-block:var(--sk-space-3)}.course-start{padding:var(--sk-space-4);background:var(--sk-accent-teal-bg);border-radius:var(--sk-radius-card);margin-block:var(--sk-space-4)}@media(max-width:760px){.classroom-layout{grid-template-columns:minmax(0,1fr)}}
</style>
