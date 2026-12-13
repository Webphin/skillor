<script setup lang="ts">
type Topic = { name: string; description: string; icon: 'finance' | 'marketing' | 'technology'; tone: 'teal' | 'amber' | 'violet' }
defineProps<{ topic: Topic; selected: boolean }>()
defineEmits<{ select: [] }>()
</script>
<template>
  <SkCard class="topic-card">
    <div :class="['topic-art', 'topic-art--' + topic.tone]">
      <EducationalIllustration :concept="topic.icon" />
    </div>
    <div class="topic-title"><SkillorIcon :name="topic.icon" weight="duotone" :size="40" /><h3>{{ topic.name }}</h3></div>
    <p>{{ topic.description }}</p>
    <SkButton variant="secondary" :pressed="selected" @click="$emit('select')">
      {{ selected ? 'Selected' : 'Explore example' }} <SkillorIcon name="arrow" :size="20" />
    </SkButton>
  </SkCard>
</template>
<style scoped>
.topic-card { display:flex; flex-direction:column; gap:var(--sk-space-3); }
.topic-art { border-radius:var(--sk-radius-control); overflow:hidden; }
.topic-title { display:flex; align-items:center; gap:var(--sk-space-2); color:var(--sk-heading); }
.topic-title h3,.topic-card p { margin:0; }
.topic-title svg { flex:none; }
.topic-art--teal + .topic-title svg { color:var(--sk-accent-teal); }
.topic-art--amber + .topic-title svg { color:var(--sk-accent-amber); }
.topic-art--violet + .topic-title svg { color:var(--sk-accent-violet); }
.topic-card .sk-button { align-self:flex-start; margin-block-start:auto; }
</style>
