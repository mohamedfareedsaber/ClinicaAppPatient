import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import type { AuthSession, PatientProfile } from '@/api/types';
import { clearPersistedCatalog, queryClient } from '@/lib/query';

const keys = {
  token: 'ma3n_access_token',
  expiresAt: 'ma3n_token_expires_at',
  patient: 'ma3n_patient_profile',
  deviceId: 'ma3n_device_id',
  onboarding: 'ma3n_onboarding_seen',
  language: 'ma3n_language',
  theme: 'ma3n_theme',
  notifications: 'ma3n_notifications_enabled',
  identityConfirmation: 'ma3n_identity_confirmation_pending'
};

type Language = 'ar' | 'en';
export type ThemePreference = 'system' | 'light' | 'dark';

interface SessionState {
  hydrated: boolean;
  accessToken: string | null;
  expiresAt: string | null;
  patient: PatientProfile | null;
  identityConfirmationPending: boolean;
  onboardingSeen: boolean;
  language: Language;
  theme: ThemePreference;
  notificationsEnabled: boolean;
  setSession: (session: AuthSession, requireIdentityConfirmation?: boolean) => Promise<void>;
  setPatient: (patient: PatientProfile) => Promise<void>;
  confirmIdentity: () => Promise<void>;
  clearSession: () => Promise<void>;
  markOnboardingSeen: () => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  hydrated: false,
  accessToken: null,
  expiresAt: null,
  patient: null,
  identityConfirmationPending: false,
  onboardingSeen: false,
  language: 'ar',
  theme: 'system',
  notificationsEnabled: true,

  setSession: async (session, requireIdentityConfirmation = false) => {
    await Promise.all([
      SecureStore.setItemAsync(keys.token, session.accessToken),
      SecureStore.setItemAsync(keys.expiresAt, session.expiresAt),
      SecureStore.setItemAsync(keys.patient, JSON.stringify(session.patient)),
      SecureStore.setItemAsync(keys.identityConfirmation, String(requireIdentityConfirmation))
    ]);
    set({
      accessToken: session.accessToken,
      expiresAt: session.expiresAt,
      patient: session.patient,
      identityConfirmationPending: requireIdentityConfirmation
    });
  },

  setPatient: async (patient) => {
    await SecureStore.setItemAsync(keys.patient, JSON.stringify(patient));
    set({ patient });
  },

  confirmIdentity: async () => {
    await SecureStore.setItemAsync(keys.identityConfirmation, 'false');
    set({ identityConfirmationPending: false });
  },

  clearSession: async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(keys.token),
      SecureStore.deleteItemAsync(keys.expiresAt),
      SecureStore.deleteItemAsync(keys.patient),
      SecureStore.deleteItemAsync(keys.identityConfirmation),
      clearPersistedCatalog()
    ]);
    set({
      accessToken: null,
      expiresAt: null,
      patient: null,
      identityConfirmationPending: false
    });
    queryClient.clear();
  },

  markOnboardingSeen: async () => {
    await SecureStore.setItemAsync(keys.onboarding, 'true');
    set({ onboardingSeen: true });
  },

  setLanguage: async (language) => {
    await SecureStore.setItemAsync(keys.language, language);
    set({ language });
  },

  setTheme: async (theme) => {
    await SecureStore.setItemAsync(keys.theme, theme);
    set({ theme });
  },

  setNotificationsEnabled: async (enabled) => {
    await SecureStore.setItemAsync(keys.notifications, String(enabled));
    set({ notificationsEnabled: enabled });
  },

  hydrate: async () => {
    const [
      accessToken,
      expiresAt,
      patientJson,
      onboarding,
      language,
      theme,
      notifications,
      identityConfirmation
    ] =
      await Promise.all([
        SecureStore.getItemAsync(keys.token),
        SecureStore.getItemAsync(keys.expiresAt),
        SecureStore.getItemAsync(keys.patient),
        SecureStore.getItemAsync(keys.onboarding),
        SecureStore.getItemAsync(keys.language),
        SecureStore.getItemAsync(keys.theme),
        SecureStore.getItemAsync(keys.notifications),
        SecureStore.getItemAsync(keys.identityConfirmation)
      ]);

    let patient: PatientProfile | null = null;
    try {
      patient = patientJson ? (JSON.parse(patientJson) as PatientProfile) : null;
    } catch {
      await SecureStore.deleteItemAsync(keys.patient);
    }

    set({
      hydrated: true,
      accessToken,
      expiresAt,
      patient,
      identityConfirmationPending: identityConfirmation === 'true',
      onboardingSeen: onboarding === 'true',
      language: language === 'en' ? 'en' : 'ar',
      theme: theme === 'light' || theme === 'dark' ? theme : 'system',
      notificationsEnabled: notifications !== 'false'
    });
  }
}));

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(keys.deviceId);
  if (existing) return existing;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(keys.deviceId, created);
  return created;
}

export async function getStoredDeviceId(): Promise<string | null> {
  return SecureStore.getItemAsync(keys.deviceId);
}

/** Development helper: mint a fresh device identity after a rate-limit lock. */
export async function resetDeviceId(): Promise<string> {
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(keys.deviceId, created);
  return created;
}
