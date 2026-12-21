<script setup lang="ts">
import type { PracticeProps } from '../../types/ui'
import type { PracticeQuestion, PracticeFeedback } from '../../types/practice'
const props=defineProps<PracticeProps>()
const answers=reactive<Record<string,string[]>>({})
const numeric=reactive<Record<string,string>>({})
const feedback=reactive<Record<string,PracticeFeedback>>({})
const pending=ref<string|null>(null),failed=ref<string|null>(null)
function choose(q:PracticeQuestion,value:string,selected:boolean){delete feedback[q.id];if(failed.value===q.id)failed.value=null;const old=answers[q.id]||[];answers[q.id]=q.kind==='single'?[value]:selected?[...old,value]:old.filter(v=>v!==value)}
async function check(q:PracticeQuestion){
 if(pending.value)return
 const response=q.kind==='numeric'?[numeric[q.id]||'']:answers[q.id]||[]
 pending.value=q.id;failed.value=null
 try{feedback[q.id]=await $fetch('/api/v1/review-practice',{method:'POST',headers:{'x-skillor-review-action':'1'},body:{publicId:props.publicId,questionId:q.id,response}})}catch{failed.value=q.id}finally{pending.value=null}
}
</script>
<template>
 <section v-if="questions.length" class="practice-list" aria-labelledby="practice-title">
  <h2 id="practice-title">Practise your understanding</h2>
  <p class="sk-caption">Check your reasoning as you learn. Responses are not recorded.</p>
  <form v-for="q in questions" :key="q.id" class="practice-question" @submit.prevent="check(q)">
   <p v-if="q.stimulus" class="stimulus">{{q.stimulus}}</p>
   <fieldset :disabled="pending===q.id"><legend>{{q.prompt}}</legend>
    <template v-if="q.kind==='numeric'"><label :for="'answer-'+q.id">Your answer</label><input :id="'answer-'+q.id" v-model="numeric[q.id]" type="text" inputmode="decimal" required maxlength="100" @input="delete feedback[q.id]; if(failed===q.id) failed=null"/></template>
    <label v-for="(option,index) in q.options" v-else :key="index" class="practice-option"><input :type="q.kind==='single'?'radio':'checkbox'" :name="q.id" :checked="(answers[q.id]||[]).includes(String(index))" @change="choose(q,String(index),($event.target as HTMLInputElement).checked)"/> {{option}}</label>
   </fieldset>
   <SkButton type="submit" :disabled="!!pending||(q.kind==='numeric'?!(numeric[q.id]||'').trim():!(answers[q.id]||[]).length)">{{pending===q.id?'Checking…':'Check answer'}}</SkButton>
   <p v-if="feedback[q.id]" class="feedback" role="status"><strong>{{feedback[q.id]?.correct?'Correct.':'Not quite.'}}</strong> {{feedback[q.id]?.explanation}}</p><p v-if="failed===q.id" role="alert">Unable to check this answer. Please check the format and retry.</p>
  </form>
 </section>
</template>
<style scoped>
.practice-list { margin-top:2rem; min-width:0; max-width:100%; overflow-wrap:anywhere; }
.practice-question { border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); padding:clamp(1rem,3vw,1.8rem); margin-block:1.2rem; min-width:0; max-width:100%; }
fieldset { border:0; padding:0; margin:0 0 1.25rem; min-width:0; max-width:100%; width:100%; }
legend { display:block; max-width:100%; white-space:normal; overflow-wrap:anywhere; font-weight:650; margin-bottom:1rem; }
.practice-option { display:flex; align-items:center; gap:.8rem; margin:.6rem 0; min-height:44px; padding:.65rem .85rem; border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); }
.practice-option:has(input:checked) { background:var(--sk-surface-selected); border-color:var(--sk-action); }
input[type=text] { display:block; max-width:100%; width:100%; min-width:0; min-height:44px; padding:.65rem .8rem; border:1px solid var(--sk-control-border); border-radius:var(--sk-radius-control); font:inherit; }
.practice-option input { flex:none; width:1rem; height:1rem; accent-color:var(--sk-action); }
.stimulus,.feedback { background:var(--sk-surface-warm); padding:1rem 1.2rem; border-radius:var(--sk-radius-control); }
</style>
