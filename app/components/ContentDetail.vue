<script setup lang="ts">
import { resolveDetail, type DetailRequest } from '~~/shared/site/discovery'
import type { SectionKey } from '~~/shared/site/navigation'
const props=defineProps<{section:SectionKey;lesson?:boolean}>()
const route=useRoute()
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
// No authoritative published-record adapter exists yet. Fail closed; do not
// fabricate records or allow credentials in the private review environment.
const resolved=resolveDetail([],request)
if(resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
if(resolved.status==='redirect')await navigateTo(resolved.location,{redirectCode:301})
if(resolved.status==='sign-in')throw createError({statusCode:503,statusMessage:'Authentication service not connected'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'" width="focused">
    <SkBreadcrumb :items="resolved.breadcrumbs"/>
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary"/>
  </SkContainer>
</template>
