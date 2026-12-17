<script setup lang="ts">
import type { FeedbackProps, FeedbackEvents } from '../../types/ui'
const props = defineProps<FeedbackProps>()
const emit = defineEmits<FeedbackEvents>()
const title = computed(() => ({ loading: 'Loading', empty: 'No results', error: 'Unable to load', success: 'Ready' })[props.state])
const icon = computed(() => props.state === 'error' ? 'error' : props.state === 'success' ? 'success' : 'information')
</script>
<template>
  <div class="feedback" :class="'feedback--' + state" :role="state==='error'?'alert':'status'" :aria-busy="state==='loading'">
    <SkillorIcon :name="icon" :size="24" />
    <div>
      <strong>{{ title }}</strong>
      <p>{{ message }}</p>
      <SkButton v-if="state === 'error'" variant="secondary" @click="emit('retry')">Retry</SkButton>
    </div>
  </div>
</template>
<style scoped>
.feedback { display:flex; align-items:flex-start; gap:var(--sk-space-3); padding:var(--sk-space-4); border-radius:var(--sk-radius-control); background:var(--sk-info-bg); color:var(--sk-info); min-block-size:7rem; overflow-wrap:anywhere; }
.feedback > svg { flex:none; }
.feedback > div { min-inline-size:0; }
.feedback p { margin-block:var(--sk-space-1) var(--sk-space-3); color:var(--sk-text); }
.feedback--error { background:var(--sk-error-bg); color:var(--sk-error); }
.feedback--success { background:var(--sk-success-bg); color:var(--sk-success); }
</style>
