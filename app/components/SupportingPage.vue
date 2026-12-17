<script setup lang="ts">
import type { SupportingPageProps } from '../../types/ui'
import { supportingFor } from '~~/shared/site/navigation'
const props = defineProps<SupportingPageProps>()
const data = computed(() => supportingFor(props.page))
// Placeholder legal/contact/guidance pages must not be indexed as final content.
// Remove this guard only when their approved, verified content is published.
const unpublished = computed(() => props.page !== 'about')
useHead(() => ({
  title: data.value.label + ' | Skillor',
  meta: unpublished.value ? [{ name: 'robots', content: 'noindex, nofollow' }] : [],
}))
</script>
<template>
  <SkContainer width="focused">
    <SkSection heading-level="h1" heading-id="support-title" :title="data.label" :description="data.description">
      <SkCard>
        <template v-if="page==='about'"><h2>Our purpose</h2><p>Skillor helps learners explore business knowledge, develop practical skills and understand professional opportunities through independent learning.</p><NuxtLink to="/learn" class="sk-button">Explore learning</NuxtLink></template>
        <template v-else-if="page==='guidance'"><p>Guidance is optional and separate from educational registration. The guidance service will be connected in its approved implementation stage.</p><NuxtLink to="/contact">Contact information</NuxtLink></template>
        <template v-else-if="page==='contact'"><p>Verified contact details and enquiry handling are not yet configured.</p><NuxtLink to="/about">About Skillor</NuxtLink></template>
        <template v-else><p>The final reviewed {{data.label.toLowerCase()}} has not been published. This route reserves the approved destination without inventing legal terms.</p><NuxtLink to="/about">About Skillor</NuxtLink></template>
      </SkCard>
    </SkSection>
  </SkContainer>
</template>
