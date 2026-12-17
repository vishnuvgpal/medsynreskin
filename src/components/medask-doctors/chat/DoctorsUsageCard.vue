<script setup lang="ts">
import { computed } from 'vue'
import type { ComputedRef } from 'vue'

import type {
  DoctorsAllocationState,
  DoctorsUsageSnapshot,
} from '@/types/medaskDoctors'

const props = defineProps<{
  usage: DoctorsUsageSnapshot | null
}>()

const DEFAULT_RESETS_AT_LABEL: string = 'Resets at 12:00 AM'
const UNMETERED_COPY: string =
  'Chats are unmetered in this deployment. No credit allowance or usage record applies.'
const NOT_AVAILABLE_LABEL: string = 'Not available'
const OVER_LIMIT_LABEL: string = 'Over limit'

// Copy for allocation states where the doctor has no spendable credits. Allocated
// and unknown states are not listed here, so they render no notice.
const ALLOCATION_NOTICE_COPY: ReadonlyMap<DoctorsAllocationState, string> = new Map<
  DoctorsAllocationState,
  string
>([
  ['not_allocated', 'No credits are allocated to you yet. Ask your Team administrator.'],
  ['inactive_subscription', "Your Team's subscription is not active, so credits are unavailable."],
  ['expired', 'Your credit allocation has expired. Unused credits can no longer be spent.'],
])

const dailyPercentage: ComputedRef<number> = computed<number>(
  (): number => props.usage?.used_percentage ?? 0,
)
const resetsAtLabel: ComputedRef<string> = computed<string>(
  (): string => props.usage?.resets_at_label ?? DEFAULT_RESETS_AT_LABEL,
)
const isUnmetered: ComputedRef<boolean> = computed<boolean>(
  (): boolean => props.usage?.accounting_enforcement_mode === 'off',
)
const isAllocated: ComputedRef<boolean> = computed<boolean>(
  (): boolean => props.usage?.allocation_state === 'allocated',
)
const allocationNotice: ComputedRef<string | null> = computed<string | null>(
  (): string | null => {
    const allocationState: DoctorsAllocationState | undefined =
      props.usage?.allocation_state
    if (allocationState === undefined) return null
    return ALLOCATION_NOTICE_COPY.get(allocationState) ?? null
  },
)
const teamName: ComputedRef<string | null> = computed<string | null>(
  (): string | null => props.usage?.team_name ?? null,
)
const isOverLimit: ComputedRef<boolean> = computed<boolean>(
  (): boolean => props.usage?.is_over_limit === true,
)
const availableCreditsLabel: ComputedRef<string> = computed<string>(
  (): string => {
    const availableCredits: number | null | undefined =
      props.usage?.available_allocation_credits
    if (availableCredits === null || availableCredits === undefined) {
      return NOT_AVAILABLE_LABEL
    }
    if (isOverLimit.value) return OVER_LIMIT_LABEL
    return String(availableCredits)
  },
)
const creditsUsedLabel: ComputedRef<string> = computed<string>(
  (): string => {
    const creditsUsed: number | null | undefined = props.usage?.doctor_credits_used
    if (creditsUsed === null || creditsUsed === undefined) return NOT_AVAILABLE_LABEL
    return String(creditsUsed)
  },
)
const partiallyMeasuredUsageCount: ComputedRef<number> = computed<number>(
  (): number => props.usage?.partially_measured_usage_count ?? 0,
)
const unmeasuredUsageCount: ComputedRef<number> = computed<number>(
  (): number => props.usage?.unmeasured_usage_count ?? 0,
)
const hasMeasurementGaps: ComputedRef<boolean> = computed<boolean>(
  (): boolean => partiallyMeasuredUsageCount.value > 0 || unmeasuredUsageCount.value > 0,
)
</script>

<template>
  <div class="doctors-usage-card" data-testid="doctors-usage-card">
    <div class="doctors-usage-header">
      <span>Today&apos;s usage</span>
      <span class="doctors-usage-value">{{ dailyPercentage }}%</span>
    </div>
    <div class="doctors-usage-track">
      <div
        class="doctors-usage-bar"
        :style="{ width: `${dailyPercentage}%` }"
      />
    </div>
    <div class="doctors-usage-footer">{{ resetsAtLabel }}</div>

    <p
      v-if="isUnmetered"
      class="doctors-usage-note"
      data-testid="doctors-usage-unmetered"
    >
      {{ UNMETERED_COPY }}
    </p>
    <dl
      v-else-if="isAllocated"
      class="doctors-usage-accounting"
      data-testid="doctors-usage-allocated"
    >
      <div
        v-if="teamName"
        class="doctors-usage-row"
      >
        <dt>Team</dt>
        <dd data-testid="doctors-usage-team">{{ teamName }}</dd>
      </div>
      <div class="doctors-usage-row">
        <dt>Available credits</dt>
        <dd
          :class="{ 'doctors-usage-over-limit': isOverLimit }"
          data-testid="doctors-usage-available-credits"
        >
          {{ availableCreditsLabel }}
        </dd>
      </div>
      <div class="doctors-usage-row">
        <dt>Credits used</dt>
        <dd data-testid="doctors-usage-credits-used">{{ creditsUsedLabel }}</dd>
      </div>
    </dl>
    <p
      v-else-if="allocationNotice !== null"
      class="doctors-usage-note"
      data-testid="doctors-usage-allocation-notice"
    >
      {{ allocationNotice }}
    </p>

    <dl
      v-if="hasMeasurementGaps"
      class="doctors-usage-accounting"
    >
      <div
        v-if="partiallyMeasuredUsageCount > 0"
        class="doctors-usage-row"
      >
        <dt>Partially measured</dt>
        <dd data-testid="doctors-usage-partially-measured">{{ partiallyMeasuredUsageCount }}</dd>
      </div>
      <div
        v-if="unmeasuredUsageCount > 0"
        class="doctors-usage-row"
      >
        <dt>Not measured</dt>
        <dd data-testid="doctors-usage-unmeasured">{{ unmeasuredUsageCount }}</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped lang="scss">
.doctors-usage-card {
  margin: 0.75rem 1rem 1rem;
  padding: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.875rem;
  background-color: rgba(255, 255, 255, 0.06);
}

.doctors-usage-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.625rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.62);
}

.doctors-usage-value {
  color: var(--medask-teal-400);
}

.doctors-usage-track {
  height: 0.375rem;
  margin-bottom: 0.5rem;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.doctors-usage-bar {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #2ba8a0, #4dbdb5);
}

.doctors-usage-footer {
  font-size: 0.71875rem;
  color: rgba(255, 255, 255, 0.55);
}

.doctors-usage-note {
  margin: 0.75rem 0 0;
  font-size: 0.71875rem;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.72);
}

.doctors-usage-accounting {
  margin: 0.75rem 0 0;
}

.doctors-usage-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.71875rem;
  line-height: 1.6;

  dt {
    margin: 0;
    font-weight: 400;
    color: rgba(255, 255, 255, 0.62);
  }

  dd {
    margin: 0;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.9);
    text-align: right;
  }
}

.doctors-usage-over-limit {
  color: var(--medask-state-failed);
}
</style>
