<script setup lang="ts">
import type { ReferenceBodyProps } from '../../types/ui'
import {referenceBlocks} from '~~/shared/site/reference-markdown'
const props=defineProps<ReferenceBodyProps>()
const anchorPrefix=useId()
const anchor=(id:string)=>anchorPrefix+'-'+id
const blocks=computed(()=>referenceBlocks(props.markdown))
const headings=computed(()=>blocks.value.filter(b=>b.kind==='heading'))
</script>
<template>
  <nav v-if="showContents&&headings.length>1" class="reference-contents" aria-label="In this article"><h2>In this article</h2><ul><li v-for="h in headings" :key="h.id"><a :href="'#'+anchor(h.id)">{{h.text}}</a></li></ul></nav>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h2 v-if="b.kind==='heading'" :id="anchor(b.id)">{{b.text}}</h2>
      <p v-else-if="b.kind==='paragraph'"><ReferenceInline :text="b.text"/></p>
      <pre v-else-if="b.kind==='code'"><code>{{b.text}}</code></pre>
      <blockquote v-else-if="b.kind==='callout'"><ReferenceInline :text="b.text"/></blockquote>
      <p v-else-if="b.kind==='equation'" class="equation"><code>{{b.text}}</code></p>
      <ol v-else-if="b.kind==='list'&&b.ordered"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ol>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ul>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col">{{cell}}</th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k">{{cell}}</td></tr></tbody></table></div>
    </template>
  </div>
</template>
<style scoped>
.reference-contents{margin-block-end:var(--sk-space-6);padding:var(--sk-space-4);background:var(--sk-surface);border-radius:var(--sk-radius-card)}
.reference-contents h2{font-size:var(--sk-type-body);margin-block-start:0}
@media(min-width:64rem){
  :global(.sk-editorial) .reference-contents{position:sticky;top:calc(var(--sk-header-height) + 1rem);float:left;width:clamp(12rem,19vw,16rem);margin-inline-start:calc(-1 * clamp(13rem,20vw,17rem));max-height:calc(100vh - var(--sk-header-height) - 2rem);overflow:auto}
}
@media(max-width:63.999rem){
  :global(.sk-editorial) .reference-contents{position:relative;max-width:100%;overflow-wrap:anywhere}
}
.reference-body h2{scroll-margin-block-start:calc(var(--sk-header-height) + 2rem)}
.reference-body table{width:100%}
.reference-body .sk-table-scroll{border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}
pre,.equation{overflow:auto;padding:1rem;background:var(--sk-surface);border-radius:var(--sk-radius-control)}blockquote{border-inline-start:3px solid var(--sk-border);padding-inline-start:1rem;margin-inline:0}</style>
