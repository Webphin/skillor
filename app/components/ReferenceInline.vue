<script setup lang="ts">
import {inlineTokens} from '~~/shared/site/reference-markdown'
const props=defineProps<{text:string}>(),tokens=computed(()=>inlineTokens(props.text))
</script>
<template><template v-for="(t,i) in tokens" :key="i"><strong v-if="t.kind==='strong'">{{t.text}}</strong><em v-else-if="t.kind==='emphasis'">{{t.text}}</em><code v-else-if="t.kind==='code'||t.kind==='equation'">{{t.text}}</code><a v-else-if="t.kind==='link'" :href="t.url" rel="noopener noreferrer">{{t.text}}</a><template v-else>{{t.text}}</template></template></template>
