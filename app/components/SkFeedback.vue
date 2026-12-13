<script setup lang="ts">
const props=defineProps<{state:'loading'|'empty'|'error'|'success';message:string}>()
const emit=defineEmits<{retry:[]}>()
</script>
<template><div class="feedback" :class="'feedback--'+state" :role="state==='error'?'alert':'status'" :aria-busy="state==='loading'"><SkillorIcon :name="state==='error'?'error':state==='success'?'success':'information'" :size="24"/><div><strong>{{state==='loading'?'Loading':state==='empty'?'No results':state==='error'?'Unable to load':'Ready'}}</strong><p>{{message}}</p><SkButton v-if="state==='error'" variant="secondary" @click="emit('retry')">Retry</SkButton></div></div></template>
<style scoped>
.feedback{display:flex;gap:var(--sk-space-3);align-items:flex-start;padding:var(--sk-space-4);border-radius:var(--sk-radius-control);background:var(--sk-info-bg);color:var(--sk-info);min-height:7rem;overflow-wrap:anywhere}.feedback>svg{flex:none}.feedback div{min-width:0}.feedback p{margin:.25rem 0 .75rem}.feedback--error{background:var(--sk-error-bg);color:var(--sk-error)}.feedback--success{background:var(--sk-success-bg);color:var(--sk-success)}
</style>
