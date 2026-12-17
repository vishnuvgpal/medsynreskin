<script setup lang="ts">
import DoctorsIcon from '@/components/medask-doctors/shared/DoctorsIcon.vue'

const props = withDefaults(
  defineProps<{
    canExport?: boolean
    isCopied?: boolean
    isRegenerating?: boolean
    isDownloading?: boolean
  }>(),
  {
    canExport: false,
    isCopied: false,
    isRegenerating: false,
    isDownloading: false,
  },
)

const emit = defineEmits<{
  regenerate: []
  copy: []
  download: []
}>()
</script>

<template>
  <footer class="doctors-summary-footer">
    <button
      type="button"
      class="doctors-summary-action"
      :disabled="props.isRegenerating"
      @click="emit('regenerate')"
    >
      <DoctorsIcon name="refresh" :size="14" />
      <span>Regenerate</span>
    </button>

    <button
      type="button"
      class="doctors-summary-action"
      :disabled="!props.canExport"
      @click="emit('copy')"
    >
      <DoctorsIcon :name="props.isCopied ? 'check' : 'copy'" :size="14" />
      <span>{{ props.isCopied ? 'Copied' : 'Copy' }}</span>
    </button>

    <!-- A button, not an anchor. The access token lives in module memory,
         so a link navigation would arrive unauthenticated and the browser
         would save the 401 envelope as a file. -->
    <button
      type="button"
      class="doctors-summary-action"
      :disabled="!props.canExport || props.isDownloading"
      @click="emit('download')"
    >
      <DoctorsIcon name="download" :size="14" />
      <span>{{ props.isDownloading ? 'Preparing…' : 'Download PDF' }}</span>
    </button>
  </footer>
</template>

<style scoped lang="scss">
.doctors-summary-footer {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--medask-ink-200);
  background-color: #fff;
}

.doctors-summary-action {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid var(--medask-ink-200);
  border-radius: 0.375rem;
  background-color: #fff;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--medask-ink-700);
  text-decoration: none;
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: var(--medask-ink-50);
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>
