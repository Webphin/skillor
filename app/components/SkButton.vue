<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'primary'|'secondary'|'neutral'|'text'; size?: 'compact'|'standard'|'prominent'; disabled?: boolean; loading?: boolean; pressed?: boolean; type?: 'button'|'submit'|'reset' }>(),{variant:'primary',size:'standard',type:'button'})
</script>
<template><button :type="type" :class="['sk-button','sk-button--'+variant,'sk-button--'+size]" :disabled="disabled||loading" :aria-busy="loading||undefined" :aria-pressed="pressed"><slot v-if="!loading"/><span v-else role="status">Loading…</span></button></template>
