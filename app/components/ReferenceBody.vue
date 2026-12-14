<script setup lang="ts">
import {referenceBlocks} from '~~/shared/site/reference-markdown'
import type {AttachmentInfo} from '~~/shared/site/d005-domain'
const props=defineProps<{markdown:string;showContents?:boolean;media?:AttachmentInfo[];publicId?:string;idPrefix?:string}>()
const imageUrl=(key:string)=>props.publicId&&props.media?.some(a=>a.key===key&&a.mime.startsWith('image/'))?'/api/v1/review-media?id='+props.publicId+'&asset='+key:null
const blocks=computed(()=>referenceBlocks(props.markdown))
const headings=computed(()=>blocks.value.filter(b=>b.kind==='heading'))
</script>
<template>
  <nav v-if="showContents&&headings.length>1" class="reference-contents" aria-label="On this page"><h2>On this page</h2><ul><li v-for="h in headings" :key="h.id"><a :href="'#'+(idPrefix||'')+h.id">{{h.text}}</a></li></ul></nav>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h3 v-if="b.kind==='heading'&&b.level===3" :id="(idPrefix||'')+b.id"><InlineMarkdown :text="b.text"/></h3><h2 v-else-if="b.kind==='heading'" :id="(idPrefix||'')+b.id"><InlineMarkdown :text="b.text"/></h2>
      <p v-else-if="b.kind==='paragraph'"><InlineMarkdown :text="b.text"/></p>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><InlineMarkdown :text="item"/></li></ul><ol v-else-if="b.kind==='ordered'"><li v-for="(item,j) in b.items" :key="j"><InlineMarkdown :text="item"/></li></ol><pre v-else-if="b.kind==='code'" tabindex="0"><code>{{b.text}}</code></pre><blockquote v-else-if="b.kind==='callout'"><InlineMarkdown :text="b.text"/></blockquote><div v-else-if="b.kind==='math'" role="math" class="reference-formula">{{b.text}}</div><figure v-else-if="b.kind==='image'"><img v-if="imageUrl(b.key)" :src="imageUrl(b.key)||undefined" :alt="b.alt" loading="lazy"/><p v-else>{{b.alt}} — illustration unavailable</p></figure>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col"><InlineMarkdown :text="cell"/></th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k"><InlineMarkdown :text="cell"/></td></tr></tbody></table></div>
    </template>
  </div>
</template>
<style scoped>
.reference-contents{margin-block-end:var(--sk-space-6);padding:var(--sk-space-4);background:var(--sk-surface);border-radius:var(--sk-radius-card)}
.reference-contents h2{font-size:var(--sk-type-body);margin-block-start:0}
.reference-body h2{scroll-margin-block-start:calc(var(--sk-header-height) + 2rem)}
.reference-body table{width:100%}
.reference-body .sk-table-scroll{border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}
.reference-body pre,.reference-formula{white-space:pre-wrap;overflow-wrap:anywhere;padding:var(--sk-space-4);background:var(--sk-surface);border-radius:var(--sk-radius-control)}.reference-body blockquote{border-inline-start:3px solid var(--sk-accent-teal);margin-inline:0;padding:var(--sk-space-4);background:var(--sk-accent-teal-bg)}.reference-body img{display:block;max-width:100%;height:auto}.reference-body figure{margin-inline:0}
</style>
