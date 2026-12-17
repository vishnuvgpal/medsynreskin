<script setup lang="ts">
import { computed, ref } from 'vue'

import DoctorsIcon from '@/components/medask-doctors/shared/DoctorsIcon.vue'
import DoctorsSummaryFooter from '@/plugins/summary/components/DoctorsSummaryFooter.vue'
import DoctorsSummarySection from '@/plugins/summary/components/DoctorsSummarySection.vue'
import { useClipboard } from '@/composables/useClipboard'
import type {
  DoctorsClinicalSummary,
  DoctorsClinicalSummarySection,
  DoctorsSummaryReviewGroup,
  DoctorsSummaryReviewPoint,
} from '@/types/medaskDoctors'

const props = withDefaults(
  defineProps<{
    summary: DoctorsClinicalSummary | null
    isOpen: boolean
    progressLabel?: string
    isDownloading?: boolean
    errorMessage?: string | null
  }>(),
  {
    progressLabel: 'Working through the conversation',
    isDownloading: false,
    errorMessage: null,
  },
)

const emit = defineEmits<{
  close: []
  summarise: []
  regenerate: []
  download: []
}>()

/** Shown with every note and carried into every copy: no compliance layer reviews a summary. */
const SUMMARY_DISCLOSURE: string =
  'This summary is not safety-reviewed the way individual answers are. AI summarisation can make mistakes. A conversation summarised can cover several topics, so please review it with an expert before using it.'

/** Heading of the points a source check left for a medical professional (27.a.6). */
const REVIEW_HEADING: string = 'To be reviewed by a medical professional'

const { copyText } = useClipboard()
const isCopied = ref<boolean>(false)

const status = computed<string | null>(() => props.summary?.status ?? null)
const isPending = computed<boolean>(() => status.value === 'pending')
const isReady = computed<boolean>(() => status.value === 'ready')
const hasFailed = computed<boolean>(() => status.value === 'failed')
const isEmpty = computed<boolean>(() => props.summary === null)
/** Nothing to show because reading it failed: offer a retry, never a new (paid) summary. */
const hasLoadError = computed<boolean>(() => isEmpty.value && props.errorMessage !== null)
/** A request failed while a note is on screen (download, regenerate, poll): keep the note, say so. */
const hasActionError = computed<boolean>(() => !isEmpty.value && props.errorMessage !== null)

const sections = computed<readonly DoctorsClinicalSummarySection[]>(
  () => props.summary?.sections ?? [],
)

const reviewPoints = computed<readonly DoctorsSummaryReviewPoint[]>(
  () => props.summary?.review_points ?? [],
)

/** Points about the conversation as a whole, listed first with no topic name. */
const generalReviewTexts = computed<readonly string[]>(() =>
  reviewPoints.value.filter((point) => point.topic_name === null).map((point) => point.text),
)

/** Points about one topic, grouped under its name in first-seen order. */
const topicReviewGroups = computed<readonly DoctorsSummaryReviewGroup[]>(() =>
  groupReviewPointsByTopic(reviewPoints.value),
)

const hasReviewPoints = computed<boolean>(() => reviewPoints.value.length > 0)

function groupReviewPointsByTopic(
  points: readonly DoctorsSummaryReviewPoint[],
): DoctorsSummaryReviewGroup[] {
  const textsByTopic: Map<string, string[]> = new Map()
  for (const point of points) {
    if (point.topic_name === null) {
      continue
    }
    const texts: string[] = textsByTopic.get(point.topic_name) ?? []
    texts.push(point.text)
    textsByTopic.set(point.topic_name, texts)
  }
  return Array.from(textsByTopic, ([topicName, texts]) => ({ topicName, texts }))
}

/** Render the review points as plain-text lines for the copied note. */
function buildReviewLines(): string[] {
  if (!hasReviewPoints.value) {
    return []
  }
  const lines: string[] = [REVIEW_HEADING]
  for (const text of generalReviewTexts.value) {
    lines.push(`- ${text}`)
  }
  for (const group of topicReviewGroups.value) {
    lines.push(group.topicName, ...group.texts.map((text) => `- ${text}`))
  }
  lines.push('')
  return lines
}

const subtitle = computed<string>((): string => {
  const summary: DoctorsClinicalSummary | null = props.summary
  if (summary === null || summary.topic_count === 0) {
    return 'Clinical summary'
  }
  return `${pluralise(summary.topic_count, 'topic')} · ${pluralise(summary.exchange_count, 'exchange')}`
})

function pluralise(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

/** Render the note as the plain text a doctor would paste into a record. */
function buildPlainText(): string {
  const lines: string[] = []
  for (const section of sections.value) {
    lines.push(section.title, section.body)
    for (const item of section.safety) {
      lines.push(`Safety: ${item}`)
    }
    lines.push('')
  }
  if (props.summary?.also_discussed) {
    lines.push(props.summary.also_discussed, '')
  }
  lines.push(...buildReviewLines())
  lines.push(SUMMARY_DISCLOSURE)
  return lines.join('\n').trim()
}

async function onCopy(): Promise<void> {
  const copied: boolean = await copyText(buildPlainText())
  if (!copied) {
    return
  }
  isCopied.value = true
  window.setTimeout((): void => {
    isCopied.value = false
  }, 2000)
}
</script>

<template>
  <aside
    class="doctors-summary-panel"
    :class="{ 'is-open': props.isOpen }"
    aria-label="Clinical summary"
  >
    <header class="doctors-summary-header">
      <div class="doctors-summary-header-row">
        <div>
          <div class="doctors-summary-title">Clinical summary</div>
          <div class="doctors-summary-subtitle">{{ subtitle }}</div>
        </div>
        <button
          type="button"
          class="doctors-summary-close"
          aria-label="Hide summary panel"
          @click="emit('close')"
        >
          <DoctorsIcon name="close" :size="16" />
        </button>
      </div>
    </header>

    <div class="doctors-summary-body" tabindex="0" role="region" aria-label="Summary content">
      <p v-if="hasActionError" class="doctors-summary-error doctors-summary-error-banner" role="alert">
        {{ props.errorMessage }}
      </p>

      <div v-if="hasLoadError" class="doctors-summary-state doctors-summary-error" role="alert">
        <DoctorsIcon name="alert" :size="20" />
        <p class="doctors-summary-state-title">Could not load the summary</p>
        <p class="doctors-summary-state-detail">{{ props.errorMessage }}</p>
        <button type="button" class="doctors-summary-primary" @click="emit('summarise')">
          Try again
        </button>
      </div>

      <div v-else-if="isEmpty" class="doctors-summary-state">
        <DoctorsIcon name="list" :size="20" />
        <p class="doctors-summary-state-title">No summary yet</p>
        <p class="doctors-summary-state-detail">
          Turn this conversation into a clinical note, grouped by topic and
          written only from what the answers said.
        </p>
        <button type="button" class="doctors-summary-primary" @click="emit('summarise')">
          Summarise this conversation
        </button>
      </div>

      <div v-else-if="isPending" class="doctors-summary-state">
        <p class="doctors-summary-state-title">Generating</p>
        <p class="doctors-summary-state-detail">{{ props.progressLabel }}…</p>
        <div class="doctors-summary-skeleton" aria-hidden="true">
          <span v-for="line in 5" :key="line" class="doctors-summary-skeleton-line" />
        </div>
      </div>

      <div v-else-if="hasFailed" class="doctors-summary-state">
        <DoctorsIcon name="alert" :size="20" />
        <p class="doctors-summary-state-title">This summary did not pass its checks</p>
        <p class="doctors-summary-state-detail">
          Nothing that fails a check is shown, so there is no partial note to
          read. {{ props.summary?.failure_reason }}
        </p>
        <button type="button" class="doctors-summary-primary" @click="emit('regenerate')">
          Try again
        </button>
      </div>

      <div v-else-if="isReady" class="doctors-summary-content">
        <DoctorsSummarySection
          v-for="section in sections"
          :key="section.topic_id"
          :section="section"
        />

        <p v-if="props.summary?.also_discussed" class="doctors-summary-also-discussed">
          {{ props.summary.also_discussed }}
        </p>

        <section v-if="hasReviewPoints" class="doctors-summary-review" aria-label="Review points">
          <h3 class="doctors-summary-review-heading">{{ REVIEW_HEADING }}</h3>
          <ul v-if="generalReviewTexts.length > 0" class="doctors-summary-review-general">
            <li v-for="text in generalReviewTexts" :key="text">{{ text }}</li>
          </ul>
          <div
            v-for="group in topicReviewGroups"
            :key="group.topicName"
            class="doctors-summary-review-topic"
          >
            <div class="doctors-summary-review-topic-name">{{ group.topicName }}</div>
            <ul>
              <li v-for="text in group.texts" :key="text">{{ text }}</li>
            </ul>
          </div>
        </section>

        <p class="doctors-summary-disclosure" role="note">
          <DoctorsIcon name="alert" :size="14" />
          <span>{{ SUMMARY_DISCLOSURE }}</span>
        </p>
      </div>
    </div>

    <DoctorsSummaryFooter
      v-if="!isEmpty"
      :can-export="isReady"
      :is-copied="isCopied"
      :is-regenerating="isPending"
      :is-downloading="props.isDownloading"
      @regenerate="emit('regenerate')"
      @copy="onCopy"
      @download="emit('download')"
    />
  </aside>
</template>

<style scoped lang="scss">
.doctors-summary-panel {
  display: none;
  flex-direction: column;
  width: var(--docs-panel-width, 22rem);
  flex-shrink: 0;
  min-height: 0;
  min-width: 0;
  border-left: 1px solid var(--medask-ink-200);
  background-color: var(--medask-ink-50);

  &.is-open {
    display: flex;
  }
}

.doctors-summary-header {
  flex-shrink: 0;
  padding: 0.875rem 1rem;
  border-bottom: 1px solid var(--medask-ink-200);
  background-color: #fff;
}

.doctors-summary-header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.doctors-summary-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--medask-ink-900);
}

.doctors-summary-subtitle {
  margin-top: 0.125rem;
  font-size: 0.75rem;
  color: var(--medask-ink-500);
}

.doctors-summary-close {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 0;
  border-radius: 0.375rem;
  background-color: transparent;
  color: var(--medask-ink-500);
  cursor: pointer;

  &:hover {
    background-color: var(--medask-ink-100);
  }
}

.doctors-summary-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0 1rem;
}

.doctors-summary-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.375rem;
  padding: 1.5rem 0;
  color: var(--medask-ink-500);
}

.doctors-summary-state-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--medask-ink-900);
}

.doctors-summary-state-detail {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.55;
  color: var(--medask-ink-600);
}

/* Same error palette as the entry views (DoctorLoginView .doctors-entry-error). */
.doctors-summary-error .doctors-summary-state-detail {
  color: #c13f3f;
}

.doctors-summary-error-banner {
  margin: 0 0 0.75rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #f3c4c4;
  border-radius: 0.75rem;
  background-color: #fff1f1;
  font-size: 0.75rem;
  line-height: 1.5;
  color: #c13f3f;
}

.doctors-summary-primary {
  margin-top: 0.5rem;
  padding: 0.4375rem 0.75rem;
  border: 0;
  border-radius: 0.375rem;
  background-color: var(--medask-ink-900);
  font-size: 0.75rem;
  font-weight: 500;
  color: #fff;
  cursor: pointer;

  &:active {
    transform: translateY(1px);
  }
}

.doctors-summary-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
  margin-top: 0.75rem;
}

.doctors-summary-skeleton-line {
  height: 0.625rem;
  border-radius: 0.1875rem;
  background-color: var(--medask-ink-200);

  &:nth-child(3n) {
    width: 72%;
  }
}

.doctors-summary-disclosure {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin: 0.875rem 0 1rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--medask-ink-200);
  border-radius: 0.375rem;
  background-color: #fff;
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--medask-ink-700);

  :deep(svg) {
    flex-shrink: 0;
    margin-top: 0.0625rem;
  }
}

.doctors-summary-review {
  margin: 0.875rem 0 0;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--medask-ink-200);
  border-radius: 0.375rem;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--medask-ink-800);

  ul {
    margin: 0.25rem 0 0;
    padding-left: 1rem;
  }
}

.doctors-summary-review-heading {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--medask-ink-800);
}

.doctors-summary-review-topic {
  margin-top: 0.5rem;
}

.doctors-summary-review-topic-name {
  font-weight: 600;
  color: var(--medask-ink-700);
}

.doctors-summary-also-discussed {
  margin: 0.875rem 0 0;
  padding-top: 0.75rem;
  border-top: 1px solid var(--medask-ink-200);
  font-size: 0.75rem;
  font-style: italic;
  line-height: 1.55;
  color: var(--medask-ink-600);
}

</style>
