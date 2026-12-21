<script setup lang="ts">
import type { IconProps, IconName } from '../../types/ui'
import { PhUserCircle, PhMagnifyingGlass, PhList, PhX, PhArrowRight, PhDownloadSimple, PhPlay, PhCaretDown, PhChartLineUp, PhMegaphone, PhCpu, PhUsersThree, PhBriefcase, PhGraduationCap, PhCheckCircle, PhWarning, PhWarningCircle, PhInfo } from '@phosphor-icons/vue'
const icons = { profile: PhUserCircle, search: PhMagnifyingGlass, menu: PhList, close: PhX, arrow: PhArrowRight, download: PhDownloadSimple, play: PhPlay, expand: PhCaretDown, finance: PhChartLineUp, marketing: PhMegaphone, technology: PhCpu, people: PhUsersThree, careers: PhBriefcase, learning: PhGraduationCap, success: PhCheckCircle, warning: PhWarning, error: PhWarningCircle, information: PhInfo } satisfies Record<IconName, unknown>
const props = withDefaults(defineProps<IconProps>(), { size: 24, weight: 'regular' })
const icon = computed(() => icons[props.name])
</script>
<template><component :is="icon" :size="size" :weight="weight" aria-hidden="true" focusable="false" /></template>
