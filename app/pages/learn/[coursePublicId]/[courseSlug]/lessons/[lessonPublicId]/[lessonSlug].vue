<script setup lang="ts">
import { isPublicId, isSlug } from '~~/shared/site/navigation'

definePageMeta({
  validate: route => isPublicId(route.params.coursePublicId) &&
    isSlug(route.params.courseSlug) &&
    isPublicId(route.params.lessonPublicId) &&
    isSlug(route.params.lessonSlug),
})
</script>

<template><ContentDetail section="learn" lesson/></template>
