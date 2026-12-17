<script setup lang="ts">
import DoctorsIcon from '@/components/medask-doctors/shared/DoctorsIcon.vue'
import { useMedaskDoctorsSummaryStore } from '@/plugins/summary/stores/medaskDoctorsSummary'

defineProps<{
  conversationId: string
}>()

const summaryStore = useMedaskDoctorsSummaryStore()
</script>

<template>
  <button
    type="button"
    class="summary-plugin-action"
    @click="summaryStore.requestSummarise()"
  >
    <DoctorsIcon name="list" :size="14" />
    <span>Summarise</span>
  </button>
</template>

<style scoped lang="scss">
/* Matches the top bar's action buttons; the plugin owns its own button. */
.summary-plugin-action {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 2.125rem;
  padding: 0 0.875rem;
  border: 1px solid var(--medask-ink-200);
  border-radius: 0.625rem;
  background-color: #fff;
  color: var(--medask-ink-700);
  font-size: 0.8125rem;
  font-weight: 600;
}
</style>
