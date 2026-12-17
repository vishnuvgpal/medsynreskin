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
// The bar turns amber, then red, as the day's usage climbs. Colour only: the
// figures and wording are the server's.
const NEAR_LIMIT_PERCENTAGE: number = 75
const LIMIT_PERCENTAGE: number = 100
const level: ComputedRef<'ok' | 'near' | 'out'> = computed<'ok' | 'near' | 'out'>(
  (): 'ok' | 'near' | 'out' => {
    if (dailyPercentage.value >= LIMIT_PERCENTAGE) return 'out'
    if (dailyPercentage.value >= NEAR_LIMIT_PERCENTAGE) return 'near'
    return 'ok'
  },
)
const hasMeasurementGaps: ComputedRef<boolean> = computed<boolean>(
  (): boolean => partiallyMeasuredUsageCount.value > 0 || unmeasuredUsageCount.value > 0,
)
</script>

<template>
  <div class="doctors-usage-card" :class="`is-${level}`" data-testid="doctors-usage-card">
    <div class="doctors-usage-header">
      <span>Today&apos;s usage</span>
      <span class="doctors-usage-value">{{ dailyPercentage }}%</span>
    </div>
    <div
      class="doctors-usage-track"
      role="progressbar"
      :aria-valuenow="dailyPercentage"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Today's usage"
    >
      <div
        class="doctors-usage-bar"
        :style="{ width: `${Math.min(100, dailyPercentage)}%` }"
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
@use '@/assets/css/doctors-mixins' as m;

.doctors-usage-card {
  position: relative;
  z-index: 1;
  margin: 8px 12px 0;
  padding: 12px 8px;
  border-top: 1px solid var(--border-secondary);
}

.doctors-usage-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--text-secondary);
  font-weight: 500;
  @include m.text-xs;
}

.doctors-usage-value {
  color: var(--text-primary);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.doctors-usage-track {
  height: 6px;
  margin-bottom: 6px;
  border-radius: var(--radius-full);
  background-color: var(--bg-quaternary);
  overflow: hidden;
}

.doctors-usage-bar {
  height: 100%;
  border-radius: var(--radius-full);
  background-color: var(--bg-accent);
  transition: width 0.2s ease;
}

.doctors-usage-footer {
  color: var(--text-tertiary);
  @include m.text-xs;
}

.doctors-usage-card.is-near {
  .doctors-usage-value { color: var(--text-warning-primary); }
  .doctors-usage-bar { background-color: var(--fg-warning-primary); }
}

.doctors-usage-card.is-out {
  .doctors-usage-value { color: var(--text-error-primary); }
  .doctors-usage-bar { background-color: var(--bg-error-solid); }
}

.doctors-usage-note {
  margin: 10px 0 0;
  color: var(--text-tertiary);
  @include m.text-xs;
}

.doctors-usage-accounting {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 1px solid var(--border-secondary);
}

.doctors-usage-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  @include m.text-xs;

  dt {
    margin: 0;
    color: var(--text-tertiary);
    font-weight: 400;
  }

  dd {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--text-primary);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.doctors-usage-over-limit {
  color: var(--text-error-primary) !important;
}
</style>
