import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { verifyDoctorCredentials, type DoctorPortalProfile } from '@/doctor-demo/auth';

const STORAGE_KEY = 'ma3n_doctor_demo_session_v1';

interface DoctorSessionState {
  hydrated: boolean;
  profile: DoctorPortalProfile | null;
  hydrate: () => Promise<void>;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useDoctorSessionStore = create<DoctorSessionState>((set) => ({
  hydrated: false,
  profile: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const profile = JSON.parse(raw) as DoctorPortalProfile;
        set({ profile, hydrated: true });
        return;
      }
    } catch {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
    set({ hydrated: true });
  },

  login: async (username, password) => {
    const profile = verifyDoctorCredentials(username, password);
    if (!profile) return false;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    set({ profile });
    return true;
  },

  logout: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    set({ profile: null });
  }
}));
