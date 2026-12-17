<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import { useMedaskDoctorsConversationHistory } from '@/composables/useMedaskDoctorsConversationHistory'
import DoctorsProfileFooter from '@/components/medask-doctors/chat/DoctorsProfileFooter.vue'
import DoctorsSidebarChatItem from '@/components/medask-doctors/chat/DoctorsSidebarChatItem.vue'
import DoctorsUsageCard from '@/components/medask-doctors/chat/DoctorsUsageCard.vue'
import DoctorsIcon from '@/components/medask-doctors/shared/DoctorsIcon.vue'
import DoctorsLogo from '@/components/medask-doctors/shared/DoctorsLogo.vue'
import { MEDASK_DOCTORS_FLAGS } from '@/lib/medaskDoctorsFlags'
import { useMedaskDoctorsAuthStore } from '@/stores/medaskDoctorsAuth'
import { useMedaskDoctorsChatStore } from '@/stores/medaskDoctorsChat'
import { useMedaskDoctorsUiStore } from '@/stores/medaskDoctorsUi'
import type { DoctorsConversationSummary } from '@/types/medaskDoctors'

const props = defineProps<{
  activeConversationId?: string
}>()

const authStore = useMedaskDoctorsAuthStore()
const chatStore = useMedaskDoctorsChatStore()
const uiStore = useMedaskDoctorsUiStore()
const router = useRouter()
const { isHydrated, isSignedIn } = storeToRefs(authStore)
const { usage, conversations } = storeToRefs(chatStore)
const { groups } = useMedaskDoctorsConversationHistory({ conversations })
const historyHeadingId: string = useId()
let hasStartedSidebarLoad: boolean = false
// True until the first history load finishes, so the list can show placeholder bars.
const isHistoryLoading = ref<boolean>(chatStore.conversations.length === 0)

// On a hard refresh the sidebar mounts before DoctorsRouteGate has restored the
// access token from the HttpOnly refresh cookie. Wait for that hydration to
// finish; otherwise these three protected requests race ahead without a Bearer
// token and each returns 401.
watch(
  [isHydrated, isSignedIn],
  async ([hydrated, signedIn]: [boolean, boolean]): Promise<void> => {
    if (
      !hydrated ||
      !signedIn ||
      hasStartedSidebarLoad ||
      chatStore.conversations.length > 0
    ) {
      return
    }

    hasStartedSidebarLoad = true
    try {
      await chatStore.loadSidebar()
    } finally {
      isHistoryLoading.value = false
    }
  },
  { immediate: true },
)

async function handleNewChat(): Promise<void> {
  chatStore.clearActiveConversation()
  await router.push('/chat')
  uiStore.closeMobileSidebar()
}

async function handleSelectConversation(conversationId: string): Promise<void> {
  await router.push(`/chat/${conversationId}`)
  uiStore.closeMobileSidebar()
}

async function handleRenameConversation(params: {
  conversationId: string
  title: string
}): Promise<void> {
  await chatStore.renameConversation({
    conversationId: params.conversationId,
    title: params.title,
  })
  uiStore.showToast({ message: 'Chat renamed' })
}

function handleDeleteConversation(
  conversation: DoctorsConversationSummary,
): void {
  uiStore.openConfirmDialog({
    title: 'Delete this chat?',
    body: `You're about to delete ${conversation.title}. This is permanent and cannot be undone.`,
    confirm_label: 'Delete chat',
    cancel_label: 'Cancel',
    danger: true,
    on_confirm: async (): Promise<void> => {
      await chatStore.deleteConversation({ conversationId: conversation.id })
      uiStore.showToast({ message: 'Chat deleted' })
      if (props.activeConversationId === conversation.id) {
        await router.push('/chat')
      }
    },
  })
}

/** Production's switched-off patients entry: shown only when the flag is on. */
async function handleOpenPatients(): Promise<void> {
  await router.push('/patients')
  uiStore.closeMobileSidebar()
}

function handleSearch(): void {
  uiStore.openSearch()
}
</script>

<template>
  <aside
    class="doctors-sidebar doctors-sidebar-gradient doctors-brand-noise"
    :class="{ 'is-open': uiStore.isMobileSidebarOpen, 'is-collapsed': uiStore.isSidebarCollapsed }"
  >
    <div class="doctors-sidebar-overlay-close">
      <button
        type="button"
        aria-label="Close navigation"
        @click="uiStore.closeMobileSidebar()"
      >
        <DoctorsIcon name="close" :size="16" />
      </button>
    </div>
    <div class="doctors-sidebar-logo-card">
      <DoctorsLogo :height="28" />
      <!-- Wide screens: fold the menu to a strip of icons. Phones open it over the page instead. -->
      <button
        type="button"
        class="doctors-sidebar-fold"
        aria-label="Collapse menu"
        title="Collapse menu"
        @click="uiStore.toggleSidebarCollapsed()"
      >
        <DoctorsIcon name="sidebar" :size="16" />
      </button>
    </div>

    <!--
      The folded menu (wide screens only): the same actions as icons, so
      search and "new" are one click away even when the menu is narrow.
    -->
    <nav class="doctors-sidebar-rail" aria-label="Menu">
      <button
        type="button"
        class="doctors-sidebar-rail-button is-expand"
        aria-label="Expand menu"
        title="Expand menu"
        @click="uiStore.toggleSidebarCollapsed()"
      >
        <span class="doctors-sidebar-rail-mark"><DoctorsLogo variant="mark" :height="22" /></span>
        <span class="doctors-sidebar-rail-expand-icon"><DoctorsIcon name="sidebar" :size="16" /></span>
      </button>
      <button type="button" class="doctors-sidebar-rail-button is-new" aria-label="New chat" title="New chat" @click="handleNewChat">
        <DoctorsIcon name="plus" :size="16" />
      </button>
      <button type="button" class="doctors-sidebar-rail-button" aria-label="Search chats" title="Search chats" @click="handleSearch">
        <DoctorsIcon name="search" :size="16" />
      </button>
      <span class="doctors-sidebar-rail-spacer" />
      <span
        class="doctors-sidebar-rail-avatar"
        :title="chatStore.sidebarSummary?.doctor_name ?? ''"
      >{{ chatStore.sidebarSummary?.initials ?? 'PS' }}</span>
    </nav>
    <!--
      Search, "New chat" and the chat history scroll together as one panel, as
      in Claude's menu, so a long history is not squeezed into a small box. The
      logo stays at the top and usage and the profile stay at the bottom.
    -->
    <div class="doctors-sidebar-scroll">
      <!-- The "new" row is outlined, not filled: the one filled button on a screen sits in the page itself. -->
      <nav class="doctors-sidebar-section" aria-label="Chats">
        <button
          type="button"
          class="doctors-sidebar-search doctors-sidebar-icon-action"
          aria-label="Search chats"
          @click="handleSearch"
        >
          <DoctorsIcon name="search" :size="14" />
          <span>Search chats</span>
        </button>
        <button type="button" class="doctors-sidebar-quiet-row doctors-sidebar-new-chat" @click="handleNewChat">
          <span class="doctors-sidebar-quiet-plus"><DoctorsIcon name="plus" :size="12" /></span>
          New chat
        </button>
        <!-- Production's patients entry. The flag is off, so this does not show. -->
        <button
          v-if="MEDASK_DOCTORS_FLAGS.patientManagement"
          type="button"
          class="doctors-sidebar-quiet-row"
          @click="handleOpenPatients"
        >
          View patients
        </button>
      </nav>
      <div
        class="doctors-sidebar-list"
        tabindex="0"
        role="region"
        aria-label="Conversation history"
      >
        <section
          v-for="group in groups"
          :key="group.id"
          :aria-labelledby="`${historyHeadingId}-${group.id}`"
          class="doctors-sidebar-history-group"
        >
          <h2
            :id="`${historyHeadingId}-${group.id}`"
            class="doctors-sidebar-list-label"
          >
            {{ group.label }}
          </h2>
          <DoctorsSidebarChatItem
            v-for="row in group.rows"
            :key="row.conversation.id"
            :conversation="row.conversation"
            :history-date="row.historyDate"
            :active="row.conversation.id === props.activeConversationId"
            :is-awaiting-answer="
              chatStore.isConversationAwaitingAnswer({
                conversationId: row.conversation.id,
              })
            "
            @select="handleSelectConversation(row.conversation.id)"
            @rename="
              handleRenameConversation({
                conversationId: row.conversation.id,
                title: $event,
              })
            "
            @delete="handleDeleteConversation(row.conversation)"
          />
        </section>

        <div
          v-if="groups.length === 0 && isHistoryLoading"
          class="doctors-sidebar-history-loading"
          role="status"
          aria-label="Loading your chats"
        >
          <span class="doctors-sidebar-skeleton is-label" />
          <span
            v-for="width in [92, 78, 86, 64, 80]"
            :key="width"
            class="doctors-sidebar-skeleton"
            :style="{ width: `${width}%` }"
          />
        </div>
        <div v-else-if="groups.length === 0" class="doctors-sidebar-history-empty">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <p class="doctors-sidebar-history-empty-title">No chats yet</p>
          <p class="doctors-sidebar-history-empty-copy">
            Your questions and answers appear here, so you can come back to them.
          </p>
        </div>
      </div>
    </div>
    <DoctorsUsageCard :usage="usage" />
    <DoctorsProfileFooter :summary="chatStore.sidebarSummary" />
  </aside>
</template>

<style scoped lang="scss">
@use '@/assets/css/doctors-mixins' as m;

.doctors-sidebar {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  height: 100dvh;
  border-right: 1px solid var(--border-secondary);
  background-color: var(--bg-secondary);
  @include m.on-grey-surface;
  color: var(--text-primary);
  overflow: hidden;
}

/* Thin, quiet scrollbars that take the text colour, so they read on the menu
   surface in light and dark. Include the short-height escape and account-menu scrollers. */
.doctors-sidebar,
.doctors-sidebar-list,
.doctors-sidebar-scroll,
:deep(.doctors-profile-menu) {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--text-quaternary) 32%, transparent) transparent;

  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track,
  &::-webkit-scrollbar-corner {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border: 2px solid transparent;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--text-quaternary) 32%, transparent);
    background-clip: padding-box;
  }

  &:hover,
  &:focus-within {
    scrollbar-color: color-mix(in srgb, var(--text-quaternary) 60%, transparent) transparent;

    &::-webkit-scrollbar-thumb {
      background-color: color-mix(in srgb, var(--text-quaternary) 60%, transparent);
    }
  }
}

/* Respect the user's high-contrast palette and native scrollbar sizing. */
@media (forced-colors: active) {
  .doctors-sidebar,
  .doctors-sidebar-list,
  .doctors-sidebar-scroll,
  :deep(.doctors-profile-menu) {
    &,
    &:hover,
    &:focus-within {
      scrollbar-width: auto;
      scrollbar-color: auto;

      &::-webkit-scrollbar,
      &::-webkit-scrollbar-track,
      &::-webkit-scrollbar-corner,
      &::-webkit-scrollbar-thumb {
        all: revert;
      }
    }
  }
}

.doctors-sidebar-list:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.doctors-sidebar--viewport-bounded {
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;

  .doctors-sidebar-logo-card,
  .doctors-sidebar-actions,
  .doctors-sidebar-nav,
  .doctors-sidebar-link-row {
    flex-shrink: 0;
  }

  .doctors-sidebar-scroll {
    flex: 1 1 0;
    min-height: 4rem;
    overflow-y: auto;
    overflow-x: hidden;
  }

  :deep(.doctors-usage-card),
  :deep(.doctors-profile-footer) {
    flex-shrink: 0;
  }

  /* In-flow account actions stay reachable inside the sidebar escape scroller. */
  :deep(.doctors-profile-menu) {
    position: static;
    min-width: 0;
    margin: 0.25rem 0.75rem;
    max-height: 12rem;
    overflow-wrap: anywhere;
    overflow-y: auto;
    overflow-x: hidden;
  }
}

.doctors-sidebar-overlay-close {
  display: none;
}

.doctors-sidebar-logo-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 20px 14px 16px 20px;
}

.doctors-sidebar-fold {
  @include m.button-icon(32px);
  border: 0;
  color: var(--text-tertiary);
}

// ── The folded menu ────────────────────────────────────────────────
.doctors-sidebar-rail {
  display: none;
}

@include m.from-md {
  .doctors-sidebar.is-collapsed {
    > :not(.doctors-sidebar-rail) {
      display: none;
    }

    .doctors-sidebar-rail {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 16px 0 14px;
    }
  }
}

.doctors-sidebar-rail-button {
  @include m.button-icon(36px);
  border: 0;
  color: var(--text-secondary);

  &:hover {
    background-color: var(--bg-tertiary);
    color: var(--text-primary);
  }

  // The "new" actions keep the filled plus of the open menu.
  &.is-new {
    border-radius: var(--radius-full);
    width: 28px;
    height: 28px;
    margin: 4px 0;
    background-color: var(--button-primary-bg);
    color: var(--button-primary-fg);

    &:hover {
      background-color: var(--button-primary-bg_hover);
      color: var(--button-primary-fg);
    }
  }

  &.is-expand {
    position: relative;
    margin-bottom: 10px;

    .doctors-sidebar-rail-expand-icon {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
    }

    // Logo at rest; the expand icon on hover, as in Claude.
    &:hover,
    &:focus-visible {
      .doctors-sidebar-rail-mark {
        opacity: 0;
      }

      .doctors-sidebar-rail-expand-icon {
        opacity: 1;
      }
    }
  }
}

.doctors-sidebar-rail-mark {
  display: flex;
}

.doctors-sidebar-rail-spacer {
  flex: 1;
}

.doctors-sidebar-rail-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background-color: var(--bg-tertiary);
  color: var(--text-secondary);
  font-weight: 600;
  @include m.text-xs;
}

.doctors-sidebar-section {
  flex-shrink: 0;
  padding: 0 12px 4px;
}

.doctors-sidebar-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  margin-bottom: 4px;
  padding: 0 10px;
  border: 1px solid var(--border-secondary);
  border-radius: var(--radius-md);
  background-color: var(--bg-primary);
  color: var(--text-tertiary);
  text-align: left;
  transition: border-color 0.15s ease;
  @include m.text-sm;
  @include m.focus-visible-ring;

  svg {
    flex-shrink: 0;
    color: var(--text-quaternary);
  }

  &:hover {
    border-color: var(--border-primary);
  }
}

// The "new" row of a section. It reads as a button (outline, primary text, a
// filled plus) so it stands out from the search field above it, but it is not
// a filled button: the one filled button on a screen sits in the page itself.
.doctors-sidebar-quiet-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 38px;
  margin-top: 4px;
  padding: 0 10px;
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  background-color: var(--bg-primary);
  box-shadow: var(--shadow-xs);
  color: var(--text-primary);
  font-weight: 600;
  text-align: left;
  transition: background-color 0.15s ease, border-color 0.15s ease;
  @include m.text-sm;
  @include m.focus-visible-ring;

  &:hover {
    border-color: var(--button-primary-bg);
    background-color: var(--bg-secondary);
  }
}

.doctors-sidebar-quiet-plus {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  background-color: var(--button-primary-bg);
  color: var(--button-primary-fg);
}

// The one scrolling area of the menu: search, New chat and the chat history.
.doctors-sidebar-scroll {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}

.doctors-sidebar-list {
  padding: 4px 12px 12px;
}

.doctors-sidebar-history-group {
  margin-bottom: 16px;
}

.doctors-sidebar-list-label {
  margin: 0;
  padding: 4px 10px 6px;
  color: var(--text-tertiary);
  font-weight: 600;
  @include m.text-xs;
}

.doctors-sidebar-history-loading {
  display: flex;
  flex-direction: column;
  padding: 4px 10px 0;
}

.doctors-sidebar-skeleton {
  display: block;
  height: 16px;
  margin-bottom: 14px;
  @include m.skeleton;

  &.is-label {
    width: 64px;
    height: 12px;
    margin-bottom: 12px;
  }
}

.doctors-sidebar-history-empty {
  margin: 4px 4px 0;
  padding: 24px 16px;
  border: 1px dashed var(--border-primary);
  border-radius: var(--radius-xl);
  text-align: center;

  svg {
    margin: 0 auto 8px;
    color: var(--text-tertiary);
  }
}

.doctors-sidebar-history-empty-title {
  margin: 0;
  color: var(--text-primary);
  font-weight: 600;
  @include m.text-sm;
}

.doctors-sidebar-history-empty-copy {
  margin: 4px 0 0;
  color: var(--text-tertiary);
  @include m.text-xs;
}

@media (max-width: 767px) {
  /* The mobile shell is block and this sidebar is fixed, not a desktop grid
     allocation. Explicit viewport units define its bound; dvh follows toolbar
     changes while vh supplies the fallback. */
  .doctors-sidebar--viewport-bounded {
    height: 100vh;
    height: 100dvh;
  }

  .doctors-sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 1100;
    width: min(280px, 84vw);
    min-width: min(280px, 84vw);
    transform: translateX(-100%);
    transition: transform 0.2s ease-out;

    &.is-open {
      transform: translateX(0);
      box-shadow: var(--shadow-xl);
    }
  }

  .doctors-sidebar-fold {
    display: none;
  }

  .doctors-sidebar-overlay-close {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2;
    display: block;

    button {
      @include m.button-icon(36px);
    }
  }
}
</style>
