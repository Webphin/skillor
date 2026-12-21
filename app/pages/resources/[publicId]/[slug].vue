<script setup lang="ts">
import { isPublicId, isSlug } from '~~/shared/site/navigation'

definePageMeta({
  validate: route => isPublicId(route.params.publicId) && isSlug(route.params.slug),
})
</script>

<template><ContentDetail section="resources"/></template>
