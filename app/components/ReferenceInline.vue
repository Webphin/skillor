<script setup lang="ts">
import type { ReferenceInlineProps } from '../../types/ui'
import type { SourceEntry } from '../../types/markdown'
import { inlineTokens } from '~~/shared/site/reference-markdown'
import { PhArrowSquareOut, PhX } from '@phosphor-icons/vue'

const props = defineProps<ReferenceInlineProps>()
const runs = computed(() => inlineTokens(props.text).map(token => {
  const index = props.sources?.findIndex(entry => entry.key === token.text) ?? -1
  return { token, number: index + 1, source: props.sources?.[index] }
}))
const preview = ref<HTMLDialogElement>()
const selected = ref<SourceEntry>()
const selectedNumber = ref(0)
function show(source: SourceEntry, number: number) {
  selected.value = source
  selectedNumber.value = number
  void nextTick(() => preview.value?.showModal())
}
function viewReference() {
  if (!selected.value) return
  preview.value?.close()
  const id = (props.sourcePrefix || 'source-') + selected.value.key
  const entry = document.getElementById(id)
  entry?.focus({ preventScroll: true })
  entry?.scrollIntoView({ block: 'center' })
  history.replaceState(history.state, '', '#' + encodeURIComponent(id))
}
</script>
<template>
  <template v-for="({token,number,source},i) in runs" :key="i">
    <strong v-if="token.kind === 'strong'">{{ token.text }}</strong>
    <em v-else-if="token.kind === 'emphasis'">{{ token.text }}</em>
    <code v-else-if="token.kind === 'code' || token.kind === 'equation'">{{ token.text }}</code>
    <a v-else-if="token.kind === 'link'" :href="token.url" rel="noopener noreferrer">{{ token.text }}</a>
    <sup v-else-if="token.kind === 'citation' && source">
      <button type="button" class="citation" aria-haspopup="dialog" :aria-label="'Reference '+number+': '+source.label" @click="show(source,number)">[{{ number }}]</button>
    </sup>
    <template v-else>{{ token.text }}</template>
  </template>
  <Teleport v-if="runs.some(run => run.source && run.token.kind === 'citation')" to="#teleports">
    <dialog ref="preview" class="reference-preview" aria-label="Source preview" @click.self="preview?.close()">
      <div v-if="selected" class="preview-panel">
        <header><strong>Reference {{ selectedNumber }}</strong><button type="button" aria-label="Close source preview" @click="preview?.close()"><PhX :size="20" /></button></header>
        <p>{{ selected.label }}</p>
        <a v-if="selected.url" :href="selected.url" target="_blank" rel="noopener noreferrer">Visit source <PhArrowSquareOut :size="16" /></a>
        <p v-else class="print-note">Printed source</p>
        <button type="button" @click="viewReference">View full reference</button>
      </div>
    </dialog>
  </Teleport>
</template>
<style scoped>
.citation { border:0; background:none; color:var(--sk-action); text-decoration:underline; font:inherit; cursor:pointer; padding:.14em .2em }
.reference-preview { width:min(90vw,24rem); border:1px solid var(--sk-border); border-radius:.9rem; padding:0; color:var(--sk-heading); font: .95rem/1.6 Inter,sans-serif; overflow-wrap:anywhere }
.reference-preview::backdrop { background:#10243866 }
.preview-panel { padding:1rem; display:grid; gap:.75rem }
.preview-panel header { display:flex; justify-content:space-between; align-items:center; gap:1rem }
.preview-panel p { margin:0 }
.preview-panel a { display:inline-flex; align-items:center; gap:.4rem }
.preview-panel button { min-height:44px; border:1px solid var(--sk-border); border-radius:.5rem; background:white; color:var(--sk-action); cursor:pointer; padding:.5rem 1rem; font:inherit }
.preview-panel header button { padding:.4rem; min-width:44px }
.print-note { color:var(--sk-text-muted) }
:global(body:has(.reference-preview[open])) { overflow:hidden }
</style>
