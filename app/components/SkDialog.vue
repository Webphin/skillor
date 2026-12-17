<script setup lang="ts">
import type { DialogProps } from '../../types/ui'
defineProps<DialogProps>()
const modal = ref<HTMLDialogElement | null>(null)
let trigger: HTMLElement | null = null
function open() {
  if (!modal.value || modal.value.open) return
  trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
  modal.value.showModal()
}
function close() { modal.value?.close() }
function restoreFocus() { trigger?.focus(); trigger = null }
defineExpose({ open, close })
</script>
<template>
  <dialog ref="modal" class="sk-dialog" :aria-labelledby="titleId" @close="restoreFocus">
    <header class="dialog-heading">
      <h2 :id="titleId">{{ title }}</h2>
      <SkIconButton name="close" label="Close dialog" @click="close" />
    </header>
    <slot />
    <SkButton variant="secondary" @click="close">Close dialog</SkButton>
  </dialog>
</template>
<style scoped>
.dialog-heading { display:flex; justify-content:space-between; align-items:flex-start; gap:var(--sk-space-3); margin-block-end:var(--sk-space-4); }
.dialog-heading h2 { margin:0; }
</style>
