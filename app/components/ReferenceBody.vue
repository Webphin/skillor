<script setup lang="ts">
import type { ReferenceBodyProps } from '../../types/ui'
import {referenceBlocks} from '~~/shared/site/reference-markdown'
const props=defineProps<ReferenceBodyProps>()
const blocks=computed(()=>referenceBlocks(props.markdown))
const headings=computed(()=>blocks.value.filter(b=>b.kind==='heading'))
</script>
<template>
  <nav v-if="showContents&&headings.length>1" class="reference-contents" aria-label="On this page"><h2>On this page</h2><ul><li v-for="h in headings" :key="h.id"><a :href="'#'+h.id">{{h.text}}</a></li></ul></nav>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h2 v-if="b.kind==='heading'" :id="b.id">{{b.text}}</h2>
      <p v-else-if="b.kind==='paragraph'">{{b.text}}</p>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j">{{item}}</li></ul>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col">{{cell}}</th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k">{{cell}}</td></tr></tbody></table></div>
    </template>
  </div>
</template>
<style scoped>
.reference-contents{margin-block-end:var(--sk-space-6);padding:var(--sk-space-4);background:var(--sk-surface);border-radius:var(--sk-radius-card)}
.reference-contents h2{font-size:var(--sk-type-body);margin-block-start:0}
.reference-body h2{scroll-margin-block-start:calc(var(--sk-header-height) + 2rem)}
.reference-body table{width:100%}
.reference-body .sk-table-scroll{border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}
</style>
