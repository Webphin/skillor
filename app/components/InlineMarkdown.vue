<script setup lang="ts">
import {inlineTokens} from '~~/shared/site/reference-markdown'
const props=defineProps<{text:string}>()
const tokens=computed(()=>inlineTokens(props.text))
</script>
<template><span><template v-for="(t,i) in tokens" :key="i"><strong v-if="t.kind==='strong'">{{t.text}}</strong><em v-else-if="t.kind==='emphasis'">{{t.text}}</em><code v-else-if="t.kind==='code'">{{t.text}}</code><a v-else-if="t.kind==='link'" :href="t.href" rel="noopener noreferrer">{{t.text}}</a><template v-else>{{t.text}}</template></template></span></template>
<style scoped>code{overflow-wrap:anywhere;background:var(--sk-surface);padding:.1em .25em;border-radius:.2em;font-size:.9em}</style>
