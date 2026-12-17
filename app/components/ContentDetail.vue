<script setup lang="ts">
import type { ContentDetailProps } from '../../types/ui'
import type { DetailRequest } from '../../types/discovery'
import {contentPath} from '~~/shared/site/navigation'
const props=defineProps<ContentDetailProps>()
const route=useRoute()
const config=useRuntimeConfig()
const account=useState<boolean>('review-account',()=>false)
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
const courseLink=props.lesson&&request.coursePublicId&&request.courseSlug?contentPath('learn',request.coursePublicId,request.courseSlug):null
const {data,error}=await useFetch('/api/v1/discovery-detail',{query:request})
if(error.value)throw createError({statusCode:error.value.statusCode===404?404:503,statusMessage:error.value.statusCode===404?'Page not found':'Content temporarily unavailable'})
const resolved=data.value
if(!resolved)throw createError({statusCode:503,statusMessage:'Content temporarily unavailable'})
if(resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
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
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'"  :width="lesson?'classroom':section==='articles'||section==='careers'?'reading':'focused'">
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <SkBreadcrumb :items="resolved.breadcrumbs"/>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption">Development reference content</p>
      <div :class="{'classroom-layout':lesson}"><aside v-if="lesson&&'modules' in resolved&&resolved.modules.length" class="classroom-sidebar"><nav aria-label="Course curriculum"><NuxtLink v-if="courseLink" :to="courseLink">Back to course</NuxtLink><details open><summary>Course curriculum</summary><section v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title"><h2>{{m.title}}</h2><ul><li v-for="item in m.lessons" :key="item.url"><NuxtLink :to="item.url" :aria-current="item.url===route.path?'page':undefined">{{item.title}}</NuxtLink></li></ul></section></details></nav></aside><SkCard>
        <p v-if="'language' in resolved&&(resolved.language||resolved.level||resolved.format)" class="sk-caption">{{[resolved.language,resolved.level,resolved.format].filter(Boolean).join(' · ')}}</p>
        <figure v-if="'illustration' in resolved && (resolved.illustration==='finance'||resolved.illustration==='marketing')" class="reference-illustration"><EducationalIllustration :concept="resolved.illustration"/><figcaption>Illustrative learning diagram</figcaption></figure>
        <div :class="{'sk-editorial':section==='articles'}"><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <template v-if="!lesson&&'modules' in resolved&&resolved.modules.length"><h2>Course curriculum</h2><p class="sk-caption">{{resolved.modules.length}} modules · {{resolved.modules.reduce((count,m)=>count+m.lessons.length,0)}} lessons</p><NuxtLink v-if="resolved.modules[0]?.lessons[0]" class="sk-button" :to="resolved.modules[0].lessons[0].url">Start learning</NuxtLink><section v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title"><h3>{{m.title}}</h3><ol><li v-for="item in m.lessons" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ol></section></template>
        <template v-if="!lesson&&'related' in resolved && resolved.related.length"><h2>{{section==='learn'?'Suggested courses':section==='articles'?'Suggested reads':'Related '+section}}</h2><ul><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <details v-if="'notesMarkdown' in resolved&&resolved.notesMarkdown" class="learning-practice"><summary>Lesson notes</summary><ReferenceBody :markdown="resolved.notesMarkdown"/></details><section v-if="'hasSolution' in resolved&&resolved.hasSolution" class="learning-practice"><h2>Suggested approach</h2><details v-if="account&&resolved.solutionMarkdown"><summary>Reveal suggested approach</summary><ReferenceBody :markdown="resolved.solutionMarkdown"/></details><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to view suggested approach</NuxtLink></section><template v-if="'hasPractice' in resolved&&resolved.hasPractice"><D005Practice v-if="account" :key="request.publicId" :public-id="request.publicId" :questions="resolved.questions"/><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></template>
        <section v-if="section==='webinars'&&'registrationAvailable' in resolved" class="learning-practice"><h2>{{resolved.cancelled?'Cancelled session':resolved.eventStatus==='previous'?'Previous session':'Participation'}}</h2><p v-if="'startsAt' in resolved&&resolved.startsAt&&resolved.timeZone"><time :datetime="resolved.startsAt">{{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:resolved.timeZone}).format(new Date(resolved.startsAt))}}</time> ({{resolved.timeZone}})</p><p>Simulated development session only. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">Test registration confirmed. There is no live meeting link for this reference session.</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':'Register for reference session'}}</SkButton><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" :to="resolved.next.url">Next: {{resolved.next.title}}</NuxtLink></nav>
        <NuxtLink v-if="section==='articles'" to="/guidance">Need guidance?</NuxtLink>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard></div>
      <NuxtLink class="back-link" :to="'/'+section">Back to {{section==='learn'?'Learn':section}}</NuxtLink>
    </SkSection>
  </SkContainer>
</template>
<style scoped>.back-link{display:inline-flex;margin-block-start:var(--sk-space-4)}li{margin-block:var(--sk-space-2)}.reference-illustration{max-width:26rem;margin:0 auto var(--sk-space-6);text-align:center}.reference-illustration figcaption{font-size:var(--sk-type-secondary);color:var(--sk-text-muted)}.learning-practice,.lesson-navigation{margin-block-start:var(--sk-space-6);border-block-start:1px solid var(--sk-border);padding-block-start:var(--sk-space-4)}.lesson-navigation{display:flex;flex-wrap:wrap;gap:var(--sk-space-4)}.classroom-layout{display:grid;grid-template-columns:minmax(13rem,19rem) minmax(0,1fr);gap:var(--sk-space-4);align-items:start;min-inline-size:0;max-inline-size:100%}.classroom-layout>*{min-inline-size:0;max-inline-size:100%}.classroom-sidebar{overflow-wrap:anywhere;padding:var(--sk-space-4);background:var(--sk-surface);border:1px solid var(--sk-border);border-radius:var(--sk-radius-card)}.classroom-sidebar h2{font-size:1rem}.classroom-sidebar summary{cursor:pointer;font-weight:600;margin-block:1rem}.classroom-sidebar details{margin-block-start:1rem}.classroom-sidebar ul{padding-inline-start:1.1rem}.classroom-sidebar a[aria-current=page]{font-weight:700;color:var(--sk-text)}@media(max-width:750px){.classroom-layout{grid-template-columns:minmax(0,1fr)}.classroom-sidebar{order:0}.classroom-layout :deep(.sk-card){padding:var(--sk-space-3)}}</style>
