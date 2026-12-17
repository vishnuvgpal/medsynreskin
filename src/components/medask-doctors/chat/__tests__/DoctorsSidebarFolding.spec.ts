import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useMedaskDoctorsUiStore } from '@/stores/medaskDoctorsUi'
import sidebarSource from '@/components/medask-doctors/chat/DoctorsSidebar.vue?raw'
import shellSource from '@/components/medask-doctors/layout/DoctorsSidebarShell.vue?raw'

beforeEach((): void => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach((): void => {
  localStorage.clear()
})

describe('menu folding', (): void => {
  it('starts open, and remembers a collapsed menu on this browser', (): void => {
    const ui = useMedaskDoctorsUiStore()
    expect(ui.isSidebarCollapsed).toBe(false)

    ui.toggleSidebarCollapsed()
    expect(localStorage.getItem('medask_doctors_sidebar_collapsed')).toBe('true')

    setActivePinia(createPinia())
    const reloaded = useMedaskDoctorsUiStore()
    expect(reloaded.isSidebarCollapsed).toBe(true)
  })

  it('keeps search and "New chat" reachable from the folded menu', (): void => {
    expect(sidebarSource).toContain('aria-label="New chat" title="New chat"')
    expect(sidebarSource).toContain('aria-label="Search chats" title="Search chats"')
  })

  it('narrows the page column and drops the resize handle while collapsed', (): void => {
    expect(shellSource).toContain('isSidebarCollapsed.value ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth.value')
    expect(shellSource).toContain('v-if="!isSidebarCollapsed"')
  })
})
