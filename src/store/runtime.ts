import { create } from 'zustand';

interface RuntimeState {
  minimumAppVersion: string | null;
  maintenanceRetryAfter: number | null;
  requireUpdate: (minimumVersion: string) => void;
  showMaintenance: (retryAfter?: number) => void;
  clearMaintenance: () => void;
}

export const useRuntimeStore = create<RuntimeState>((set) => ({
  minimumAppVersion: null,
  maintenanceRetryAfter: null,
  requireUpdate: (minimumAppVersion) => set({ minimumAppVersion }),
  showMaintenance: (retryAfter) =>
    set({ maintenanceRetryAfter: retryAfter && retryAfter > 0 ? retryAfter : 60 }),
  clearMaintenance: () => set({ maintenanceRetryAfter: null })
}));
