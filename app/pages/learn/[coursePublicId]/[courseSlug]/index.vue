<script setup lang="ts">
import { isPublicId, isSlug } from '~~/shared/site/navigation'

definePageMeta({
  validate: route => isPublicId(route.params.coursePublicId) && isSlug(route.params.courseSlug),
})
</script>

<template><ContentDetail section="learn"/></template>
