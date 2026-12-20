<script setup lang="ts">
import type { ReferenceInlineProps } from '../../types/ui'
import { inlineTokens } from '~~/shared/site/reference-markdown'

const props = defineProps<ReferenceInlineProps>()
const runs = computed(() => inlineTokens(props.text).map(token => {
  const index = props.sources?.findIndex(entry => entry.key === token.text) ?? -1
  return { token, number: index + 1, source: props.sources?.[index] }
}))
</script>
<template>
  <template v-for="({token,number,source},i) in runs" :key="i">
    <strong v-if="token.kind === 'strong'">{{ token.text }}</strong>
    <em v-else-if="token.kind === 'emphasis'">{{ token.text }}</em>
    <code v-else-if="token.kind === 'code' || token.kind === 'equation'">{{ token.text }}</code>
    <a v-else-if="token.kind === 'link'" :href="token.url" rel="noopener noreferrer">{{ token.text }}</a>
    <sup v-else-if="token.kind === 'citation' && source">
      <a :href="'#source-'+source.key" :aria-label="'Reference '+number+': '+source.label">[{{ number }}]</a>
      <span role="tooltip">{{ source.label }}</span>
    </sup>
    <template v-else>{{ token.text }}</template>
  </template>
</template>
<style scoped>
sup { position:relative }
sup span { display:none; position:absolute; width:min(16rem,70vw); padding:.8rem; bottom:100%; background:#142c43; color:white; border-radius:.6rem; font: .9rem/1.4 Inter,sans-serif; overflow-wrap:anywhere; z-index:5 }
sup:hover span,sup:focus-within span { display:block }
@media(max-width:48rem) { sup span { position:fixed; left:5vw; bottom:5rem } }
</style>
