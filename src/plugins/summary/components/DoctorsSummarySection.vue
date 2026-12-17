<script setup lang="ts">
import DoctorsIcon from '@/components/medask-doctors/shared/DoctorsIcon.vue'
import type { DoctorsClinicalSummarySection } from '@/types/medaskDoctors'

const props = defineProps<{
  section: DoctorsClinicalSummarySection
}>()
</script>

<template>
  <article class="doctors-summary-section">
    <h3 class="doctors-summary-section-title">{{ props.section.title }}</h3>
    <p class="doctors-summary-section-body">{{ props.section.body }}</p>

    <div v-if="props.section.safety.length > 0" class="doctors-summary-safety">
      <div class="doctors-summary-safety-heading">
        <DoctorsIcon name="alert" :size="13" />
        <span>Safety</span>
      </div>
      <ul class="doctors-summary-safety-list">
        <li v-for="item in props.section.safety" :key="item">{{ item }}</li>
      </ul>
    </div>

  </article>
</template>

<style scoped lang="scss">
.doctors-summary-section {
  padding: 0.875rem 0;
  border-bottom: 1px solid var(--medask-ink-200);

  &:last-child {
    border-bottom: 0;
  }
}

.doctors-summary-section-title {
  margin: 0 0 0.375rem;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--medask-ink-900);
}

.doctors-summary-section-body {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.6;
  color: var(--medask-ink-700);
  white-space: pre-wrap;
}

.doctors-summary-safety {
  margin-top: 0.625rem;
  padding: 0.5rem 0.625rem;
  border-left: 2px solid var(--medask-amber-500, #b45309);
  background-color: var(--medask-amber-50, #fffbeb);
  border-radius: 0 0.25rem 0.25rem 0;
}

.doctors-summary-safety-heading {
  display: flex;
  align-items: center;
  gap: 0.3125rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--medask-amber-700, #92400e);
}

.doctors-summary-safety-list {
  margin: 0.25rem 0 0;
  padding-left: 1rem;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--medask-ink-800);
}

</style>
