import { create } from "zustand"
import { persist } from "zustand/middleware"

interface AssistantDrawerState {
  isOpen: boolean
  isDocked: boolean
  showPromoCard: boolean
  activeConversationId: string | null
  initialPrompt: string | null
  openDrawer: (prompt?: string, conversationId?: string) => void
  openAssistantDrawer: (prompt?: string, conversationId?: string) => void
  closeDrawer: () => void
  toggleDrawer: () => void
  toggleDocked: () => void
  setDocked: (docked: boolean) => void
  setShowPromoCard: (show: boolean) => void
  setActiveConversationId: (id: string | null) => void
  clearInitialPrompt: () => void
}

export const useAssistantDrawerStore = create<AssistantDrawerState>()(
  persist(
    (set) => ({
      isOpen: false,
      isDocked: false,
      showPromoCard: true,
      activeConversationId: null,
      initialPrompt: null,

      openDrawer: (prompt, conversationId) =>
        set((state) => ({
          isOpen: true,
          initialPrompt: prompt !== undefined ? prompt : state.initialPrompt,
          activeConversationId:
            conversationId !== undefined
              ? conversationId
              : state.activeConversationId,
        })),

      openAssistantDrawer: (prompt, conversationId) =>
        set((state) => ({
          isOpen: true,
          initialPrompt: prompt !== undefined ? prompt : state.initialPrompt,
          activeConversationId:
            conversationId !== undefined
              ? conversationId
              : state.activeConversationId,
        })),

      closeDrawer: () =>
        set({
          isOpen: false,
        }),

      toggleDrawer: () =>
        set((state) => ({
          isOpen: !state.isOpen,
        })),

      toggleDocked: () =>
        set((state) => ({
          isDocked: !state.isDocked,
        })),

      setDocked: (docked: boolean) =>
        set({
          isDocked: docked,
        }),

      setShowPromoCard: (show: boolean) =>
        set({
          showPromoCard: show,
        }),

      setActiveConversationId: (id) =>
        set({
          activeConversationId: id,
        }),

      clearInitialPrompt: () =>
        set({
          initialPrompt: null,
        }),
    }),
    {
      name: "cc-assistant-drawer-store",
      partialize: (state) => ({
        isDocked: state.isDocked,
        showPromoCard: state.showPromoCard,
      }),
    }
  )
)
