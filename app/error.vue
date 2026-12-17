<script setup lang="ts">
import type { ErrorPageProps } from '../types/ui'
const props=defineProps<ErrorPageProps>()
const notFound=computed(()=>props.error.statusCode===404)
useHead(() => ({ title: notFound.value ? 'Page Not Found | Skillor' : 'Something Went Wrong | Skillor' }))
</script>
<template>
  <NuxtLayout><SkContainer width="focused"><SkSection heading-level="h1" heading-id="error-title" :title="notFound?'Page not found':'Something went wrong'">
    <p>{{notFound?'This page or published record is not available.':'The request could not be completed.'}}</p>
    <SkButton @click="clearError({redirect:'/'})">Return home</SkButton>
  </SkSection></SkContainer></NuxtLayout>
</template>
