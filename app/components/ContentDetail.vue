<script setup lang="ts">
import { isPublicId, isSlug } from '~~/shared/site/navigation'
const props=defineProps<{section:string;lesson?:boolean}>()
const route=useRoute()
const ids=props.lesson?[route.params.coursePublicId,route.params.lessonPublicId]:[route.params.publicId ?? route.params.coursePublicId]
const slugs=props.lesson?[route.params.courseSlug,route.params.lessonSlug]:[route.params.slug ?? route.params.courseSlug]
// Never infer a published record from a valid-looking identity. D005/D012/D013
// supply authoritative lookup, authorization and canonical slug resolution.
if (!ids.every(isPublicId) || !slugs.every(isSlug)) throw createError({statusCode:404,statusMessage:'Page not found'})
throw createError({statusCode:404,statusMessage:'Page not found'})
</script>
<template><div/></template>
