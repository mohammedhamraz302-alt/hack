import { create } from 'zustand';
import { authApi, twinApi } from './api';

let toastTimer = null;

export const useStore = create((set, get) => ({
  token: localStorage.getItem('bodyverse_token'),
  user: null,
  snapshot: null,
  timeline: [],
  insights: [],
  savedScenarios: [],
  preview: null,
  loading: false,
  saving: false,
  error: null,
  toast: null,
  selectedDayIndex: null,
  twinView: 'front',
  twinMode: 'internal',
  twinSelected: 'nervous',
  twinIsolate: false,
  twinShowPins: true,

  setTwinView: (twinView) => set({ twinView }),
  setTwinMode: (twinMode) => set({ twinMode }),
  setTwinSelected: (twinSelected) => set({ twinSelected }),
  setTwinIsolate: (twinIsolate) => set({ twinIsolate }),
  setTwinShowPins: (twinShowPins) => set({ twinShowPins }),

  setSelectedDayIndex: (idx) => set({ selectedDayIndex: idx, preview: null }),
  clearPreview: () => set({ preview: null }),
  clearError: () => set({ error: null }),

  notify: (message, type = 'success') => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: { message, type, id: Date.now() } });
    toastTimer = setTimeout(() => {
      set({ toast: null });
    }, 3400);
  },
  dismissToast: () => set({ toast: null }),

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authApi.login(email, password);
      localStorage.setItem('bodyverse_token', data.token);
      set({ token: data.token, user: data.user, loading: false, preview: null, selectedDayIndex: null });
      await get().loadDemo();
      return true;
    } catch (error) {
      set({ error: error.message, loading: false });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authApi.register(name, email, password);
      localStorage.setItem('bodyverse_token', data.token);
      set({ token: data.token, user: data.user, loading: false, preview: null, selectedDayIndex: null });
      await get().loadDemo();
      return true;
    } catch (error) {
      set({ error: error.message, loading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('bodyverse_token');
    set({
      token: null,
      user: null,
      snapshot: null,
      timeline: [],
      insights: [],
      savedScenarios: [],
      preview: null,
      selectedDayIndex: null,
      error: null
    });
  },

  loadDemo: async () => {
    set({ loading: true, error: null });
    try {
      const [meRes, todayRes, timelineRes, insightsRes, savedRes] = await Promise.all([
        authApi.me(),
        twinApi.today(),
        twinApi.timeline(14),
        twinApi.insights(20),
        twinApi.saved().catch(() => ({ data: { scenarios: [] } }))
      ]);
      if (!meRes?.data?.user) {
        get().logout();
        return;
      }
      const snaps = timelineRes.data.snapshots || [];
      const curIdx = get().selectedDayIndex;
      const nextIdx =
        snaps.length === 0
          ? null
          : curIdx !== null && curIdx >= 0 && curIdx < snaps.length
            ? curIdx
            : snaps.length - 1;
      set({
        user: meRes?.data?.user || get().user,
        snapshot: todayRes.data.snapshot,
        timeline: snaps,
        insights: insightsRes.data.insights || [],
        savedScenarios: savedRes.data.scenarios || [],
        selectedDayIndex: nextIdx,
        loading: false
      });
    } catch (error) {
      if (error.code === 'UNAUTHORIZED' || error.code === 'INVALID_TOKEN') {
        get().logout();
      } else {
        set({ error: error.message, loading: false });
      }
    }
  },

  setSnapshot: (snapshot) => set({ snapshot }),

  runPreview: async (baseDate, overrides) => {
    try {
      const { data } = await twinApi.whatif({ baseDate, overrides });
      set({ preview: data });
      return data;
    } catch (error) {
      set({ error: error.message });
      return null;
    }
  },

  saveLog: async (log) => {
    set({ saving: true, error: null });
    try {
      const { data } = await twinApi.saveLog(log);
      set({ snapshot: data.snapshot, preview: null, saving: false });
      await get().loadDemo();
      get().notify('Daily physiological log saved and twin recalculated.');
      return data;
    } catch (error) {
      set({ error: error.message, saving: false });
      get().notify(error.message || 'Failed to save log', 'error');
      return null;
    }
  },

  saveScenario: async ({ baseDate, overrides, name }) => {
    set({ saving: true });
    try {
      const { data } = await twinApi.whatif({ baseDate, overrides, save: true, name });
      const savedRes = await twinApi.saved();
      set({ savedScenarios: savedRes.data.scenarios || [], saving: false });
      get().notify(`Saved scenario "${name || 'Lifestyle scenario'}".`);
      return data;
    } catch (error) {
      set({ saving: false });
      get().notify(error.message || 'Could not save scenario', 'error');
      return null;
    }
  },

  deleteScenario: async (id) => {
    try {
      await twinApi.deleteSaved(id);
      set((state) => ({
        savedScenarios: state.savedScenarios.filter((item) => item.id !== id)
      }));
      get().notify('Scenario removed.');
    } catch (error) {
      get().notify(error.message || 'Failed to delete scenario', 'error');
    }
  },

  updateProfile: async (profile) => {
    set({ saving: true });
    try {
      const { data } = await twinApi.updateProfile(profile);
      set({ user: data.user, saving: false });
      await get().loadDemo();
      get().notify('Profile updated and twin rules calibrated.');
      return data.user;
    } catch (error) {
      set({ saving: false });
      get().notify(error.message || 'Failed to update profile', 'error');
      return null;
    }
  },

  resetDemo: async () => {
    set({ loading: true, preview: null, selectedDayIndex: null });
    try {
      await twinApi.reset();
      await get().loadDemo();
      const snaps = get().timeline;
      if (snaps.length) set({ selectedDayIndex: snaps.length - 1 });
      get().notify('14-day digital twin baseline restored.');
      return true;
    } catch (error) {
      set({ loading: false });
      get().notify(error.message || 'Failed to reset twin story', 'error');
      return false;
    }
  }
}));
