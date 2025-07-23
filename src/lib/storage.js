import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// In-memory fallback storage for WebView edge cases
let memoryStorage = {};

// Safe storage adapter with optimized error handling
const safeStorage = {
  getItem: (name) => {
    if (typeof window !== 'undefined') {
      try {
        const value = window.localStorage.getItem(name);
        if (value !== null) {
          return value;
        }
      } catch (e) {
        // Silent fallback to memory storage
      }
      return memoryStorage[name] || null;
    }
    return null;
  },
  setItem: (name, value) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(name, value);
      } catch (e) {
        memoryStorage[name] = value;
      }
    } else {
      memoryStorage[name] = value;
    }
  },
  removeItem: (name) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(name);
      } catch (e) {
        // Silent error handling
      }
      delete memoryStorage[name];
    } else {
      delete memoryStorage[name];
    }
  },
};

export const useStore = create(
  persist(
    (set, get) => ({
      // Existing state
      user: null,
      spaiPoints: 0,
      agentTickets: 3,
      agentPasses: 0,
      earningTimer: {
        isActive: false,
        timeRemaining: 0,
        startTimestamp: null,
        hasAwardedPoints: false,
      },
      hasCompletedTwitterFollow: false,
      tasks: {
        dailyReward: { completed: false, lastCompleted: null },
        rtPost: { completed: false },
        followX: { completed: false },
        inviteFive: { completed: false },
      },
      invitationCode: null,
      invitedUsers: 0,

      // New state for QuantumGround
      savedIdeas: [],
      userStats: {
        totalIdeas: 0,
        sharedCount: 0,
        sentToHQ: 0,
        progressValue: 0,
      },
      conversation: [],

      // Existing methods
      setUser: (user) => {
        const code = user?.id ? `SPAI-${user.id}-${Math.random().toString(36).slice(2, 8)}` : null;
        set({ user, invitationCode: code });
      },
      addSpaiPoints: (points) =>
        set((state) => ({ spaiPoints: state.spaiPoints + points })),
      addAgentTickets: (count) =>
        set((state) => ({
          agentTickets: state.agentTickets + count,
        })),
      useAgentTicket: () =>
        set((state) => {
          if (state.agentTickets > 0) {
            return { agentTickets: state.agentTickets - 1 };
          }
          return state;
        }),
      addAgentPass: (count) =>
        set((state) => ({ agentPasses: state.agentPasses + count })),
      purchasePass: (count) => {
        const cost = count === 1 ? 500 : count === 5 ? 2000 : 0;
        if (!cost || get().spaiPoints < cost) return false;
        set((state) => ({
          spaiPoints: state.spaiPoints - cost,
          agentPasses: state.agentPasses + count,
        }));
        return true;
      },
      startEarningTimer: (duration) =>
        set({
          earningTimer: {
            isActive: true,
            timeRemaining: duration,
            startTimestamp: Date.now(),
            hasAwardedPoints: false,
          },
        }),
      updateEarningTimer: () =>
        set((state) => {
          const { earningTimer } = state;
          if (!earningTimer.isActive) return state;

          if (earningTimer.startTimestamp) {
            const duration = 6 * 60 * 60;
            const elapsedSeconds = Math.floor((Date.now() - earningTimer.startTimestamp) / 1000);
            const newTimeRemaining = Math.max(duration - elapsedSeconds, 0);

            if (newTimeRemaining <= 0 && !earningTimer.hasAwardedPoints) {
              return {
                spaiPoints: state.spaiPoints + 2000,
                earningTimer: {
                  isActive: false,
                  timeRemaining: 0,
                  startTimestamp: null,
                  hasAwardedPoints: true,
                },
              };
            } else if (newTimeRemaining > 0) {
              return {
                earningTimer: {
                  ...earningTimer,
                  timeRemaining: newTimeRemaining,
                },
              };
            }
          }
          return state;
        }),
      formatTime: (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
          .toString()
          .padStart(2, '0')}`;
      },
      completeTask: (taskName, points) => {
        const today = new Date().toDateString();
        set((state) => {
          const tasks = { ...state.tasks };
          if (taskName === 'dailyReward') {
            if (tasks.dailyReward.lastCompleted !== today) {
              tasks.dailyReward = { completed: true, lastCompleted: today };
              return { tasks, spaiPoints: state.spaiPoints + points, agentTickets: state.agentTickets + 1 };
            }
          } else if (!tasks[taskName].completed) {
            tasks[taskName] = { completed: true };
            return { tasks, spaiPoints: state.spaiPoints + points, agentTickets: state.agentTickets + 1 };
          }
          return state;
        });
      },
      resetDailyTasks: () => {
        const today = new Date().toDateString();
        set((state) => {
          if (state.tasks.dailyReward.lastCompleted !== today) {
            return {
              tasks: {
                ...state.tasks,
                dailyReward: { completed: false, lastCompleted: null },
              },
            };
          }
          return state;
        });
      },
      addReferral: () => {
        set((state) => {
          const newInvitedUsers = state.invitedUsers + 1;
          return {
            invitedUsers: newInvitedUsers,
            agentPasses: state.agentPasses + 1,
            spaiPoints:
              newInvitedUsers >= 5 && !state.tasks.inviteFive.completed
                ? state.spaiPoints + 5000
                : state.spaiPoints,
            tasks:
              newInvitedUsers >= 5
                ? { ...state.tasks, inviteFive: { completed: true } }
                : state.tasks,
            agentTickets: state.agentTickets + 1,
          };
        });
      },
      setTwitterFollowCompleted: (value) =>
        set((state) => ({
          tasks: { ...state.tasks, followX: { completed: value } },
        })),

      // New methods for QuantumGround
      setSavedIdeas: (ideas) => set({ savedIdeas: ideas }),
      setUserStats: (stats) => set({ userStats: stats }),
      setConversation: (convo) => set({ conversation: convo.slice(-20) }), // Limit to last 20 messages
      saveIdea: (idea) =>
        set((state) => ({
          savedIdeas: [idea, ...state.savedIdeas],
        })),
      deleteIdea: (id) =>
        set((state) => ({
          savedIdeas: state.savedIdeas.filter((idea) => idea.id !== id),
        })),
      finalizeIdea: (id) =>
        set((state) => ({
          savedIdeas: state.savedIdeas.map((idea) =>
            idea.id === id ? { ...idea, finalized: true, tags: [...idea.tags, 'Finalized'] } : idea
          ),
          conversation: state.conversation.map((msg) =>
            msg.id === id ? { ...msg, finalized: true } : msg
          ),
        })),
      updateUserStats: (updates) =>
        set((state) => ({
          userStats: { ...state.userStats, ...updates },
        })),
      addConversationMessage: (message) =>
        set((state) => ({
          conversation: [...state.conversation, message].slice(-20), // Keep last 20 messages
        })),
    }),
    {
      name: 'ORVN-storage',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        user: state.user,
        spaiPoints: state.spaiPoints,
        agentTickets: state.agentTickets,
        agentPasses: state.agentPasses,
        earningTimer: state.earningTimer,
        hasCompletedTwitterFollow: state.hasCompletedTwitterFollow,
        tasks: state.tasks,
        invitationCode: state.invitationCode,
        invitedUsers: state.invitedUsers,
        savedIdeas: state.savedIdeas,
        userStats: state.userStats,
        conversation: state.conversation,
      }),
    }
  )
);

// Optimized intervals with debounced updates and error boundaries
let timerIntervalId;
let lastTimerUpdate = 0;

if (typeof window !== 'undefined') {
  timerIntervalId = setInterval(() => {
    const now = Date.now();
    if (now - lastTimerUpdate < 30000) return; // Throttle 
    lastTimerUpdate = now;

    try {
      useStore.getState().updateEarningTimer();
      useStore.getState().resetDailyTasks();
    } catch (e) {
      // Silent error handling
    }
  }, 1000);

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    if (timerIntervalId) clearInterval(timerIntervalId);
  });
}