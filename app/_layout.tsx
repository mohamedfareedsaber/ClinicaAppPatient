import '../global.css';

import * as Sentry from '@sentry/react-native';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError, errorCodes } from '@/api/errors';
import { authService } from '@/api/services';
import { AppFeedbackProvider } from '@/components/AppFeedback';
import { BrandLoader } from '@/components/BrandLoader';
import { doctorPortalEnabled } from '@/config/development';
import { useI18n } from '@/i18n';
import type { NotificationRouteData } from '@/lib/notificationNavigation';
import { openNotificationDestination } from '@/lib/notificationNavigation';
import { enablePushNotifications, subscribeToNotificationEvents } from '@/lib/push';
import { queryClient, queryPersistOptions } from '@/lib/query';
import { getStoredDeviceId, useSessionStore } from '@/store/session';
import { useDoctorSessionStore } from '@/store/doctor-session';
import { useRuntimeStore } from '@/store/runtime';
import { useAppTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

Sentry.init({
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn),
  sendDefaultPii: false,
  tracesSampleRate: __DEV__ ? 0 : 0.1
});

function RootLayout() {
  const segments = useSegments();
  const bootstrapped = useRef(false);
  const hydrated = useSessionStore((state) => state.hydrated);
  const doctorHydrated = useDoctorSessionStore((state) => state.hydrated);
  const doctorProfile = useDoctorSessionStore((state) => state.profile);
  const accessToken = useSessionStore((state) => state.accessToken);
  const identityConfirmationPending = useSessionStore(
    (state) => state.identityConfirmationPending
  );
  const minimumAppVersion = useRuntimeStore((state) => state.minimumAppVersion);
  const maintenanceRetryAfter = useRuntimeStore((state) => state.maintenanceRetryAfter);
  const theme = useAppTheme();
  const { rtl } = useI18n();
  const [fontsLoaded, fontError] = useFonts({
    Alexandria: require('../assets/fonts/Alexandria-Regular.ttf'),
    AlexandriaMedium: require('../assets/fonts/Alexandria-Medium.ttf'),
    AlexandriaSemiBold: require('../assets/fonts/Alexandria-SemiBold.ttf'),
    AlexandriaBold: require('../assets/fonts/Alexandria-Bold.ttf')
  });

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    void (async () => {
      await Promise.all([
        useSessionStore.getState().hydrate(),
        useDoctorSessionStore.getState().hydrate()
      ]);
      const state = useSessionStore.getState();
      const expired = state.expiresAt ? new Date(state.expiresAt).getTime() <= Date.now() + 30_000 : true;
      if ((!state.accessToken || expired) && (await getStoredDeviceId())) {
        try {
          const session = await authService.open();
          if (session) await state.setSession(session);
        } catch (error) {
          if (
            error instanceof ApiError &&
            [
              errorCodes.deviceRevoked,
              errorCodes.deviceNotBound,
              errorCodes.patientInactive
            ].includes(
              error.code as
                | typeof errorCodes.deviceRevoked
                | typeof errorCodes.deviceNotBound
                | typeof errorCodes.patientInactive
            )
          ) {
            await state.clearSession();
          }
        }
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated || !doctorHydrated) return;
    void SplashScreen.hideAsync();
  }, [doctorHydrated, fontError, fontsLoaded, hydrated]);

  useEffect(() => {
    if (!hydrated || !doctorHydrated) return;
    const rootSegment = String(segments[0] ?? '');
    const inAuth = rootSegment === '(auth)';
    const inDoctorArea = rootSegment === '(doctor-tabs)' || rootSegment === 'doctor';
    const inDoctorLogin = segments.some((segment) => segment === 'doctor-login');
    const inIdentityConfirmation = rootSegment === 'identity-confirm';
    const inUpdateRequired = rootSegment === 'update-required';
    const inMaintenance = rootSegment === 'maintenance';
    const activeDoctorProfile = doctorPortalEnabled ? doctorProfile : null;

    if (!doctorPortalEnabled && (inDoctorArea || inDoctorLogin)) {
      router.replace(accessToken ? '/(tabs)' : '/(auth)');
      return;
    }
    if (minimumAppVersion) {
      if (!inUpdateRequired) router.replace('/update-required' as never);
      return;
    }
    if (maintenanceRetryAfter !== null) {
      if (!inMaintenance) router.replace('/maintenance' as never);
      return;
    }
    if (inUpdateRequired || inMaintenance) {
      router.replace(activeDoctorProfile ? ('/(doctor-tabs)' as never) : accessToken ? '/(tabs)' : '/(auth)');
      return;
    }
    if (activeDoctorProfile) {
      if (inAuth && !inDoctorLogin) {
        router.replace('/(doctor-tabs)' as never);
      } else if (!inDoctorArea && !inAuth) {
        router.replace('/(doctor-tabs)' as never);
      }
      return;
    }
    if (!accessToken && !inAuth) {
      router.replace('/(auth)');
    } else if (
      accessToken &&
      identityConfirmationPending &&
      !inIdentityConfirmation
    ) {
      router.replace('/identity-confirm');
    } else if (
      accessToken &&
      !identityConfirmationPending &&
      (inAuth || inIdentityConfirmation || rootSegment === 'index' || rootSegment === '')
    ) {
      router.replace('/(tabs)');
    }
  }, [
    accessToken,
    doctorHydrated,
    doctorProfile,
    hydrated,
    identityConfirmationPending,
    maintenanceRetryAfter,
    minimumAppVersion,
    segments
  ]);

  useEffect(() => {
    if (!accessToken || identityConfirmationPending) return;

    let disposed = false;
    let removeSubscriptions: () => void = () => undefined;

    void subscribeToNotificationEvents(
      () => {
        void queryClient.invalidateQueries({ queryKey: ['notification-count'] });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      },
      (data) => {
        openNotificationDestination(
          data as NotificationRouteData
        );
      }
    ).then((subscription) => {
      if (disposed) subscription.remove();
      else removeSubscriptions = subscription.remove;
    });

    return () => {
      disposed = true;
      removeSubscriptions();
    };
  }, [accessToken, identityConfirmationPending]);

  useEffect(() => {
    if (!accessToken || identityConfirmationPending) return;
    if (!useSessionStore.getState().notificationsEnabled) return;
    void enablePushNotifications().catch((error) => {
      Sentry.captureException(error, { tags: { feature: 'push-registration' } });
    });
  }, [accessToken, identityConfirmationPending]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.canvas);
  }, [theme.colors.canvas]);

  if (!hydrated || !doctorHydrated || (!fontsLoaded && !fontError)) {
    return (
      <View className="flex-1 bg-canvas" style={theme.variables}>
        <BrandLoader message={undefined} />
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-canvas"
      style={[theme.variables, { direction: rtl ? 'rtl' : 'ltr' }]}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={queryPersistOptions}>
            <StatusBar style={theme.dark ? 'light' : 'dark'} />
            <AppFeedbackProvider>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: rtl ? 'slide_from_left' : 'slide_from_right'
              }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="(doctor-tabs)" />
              <Stack.Screen name="doctor" />
              <Stack.Screen name="identity-confirm" />
              <Stack.Screen name="update-required" options={{ gestureEnabled: false }} />
              <Stack.Screen name="maintenance" options={{ gestureEnabled: false }} />
              <Stack.Screen name="booking" />
              <Stack.Screen name="reservation/[id]" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="developer" />
              <Stack.Screen name="pending-results" />
              <Stack.Screen name="upload-result" />
              <Stack.Screen name="result-preview" />
              <Stack.Screen name="emr" />
            </Stack>
            </AppFeedbackProvider>
          </PersistQueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </View>
  );
}

export default Sentry.wrap(RootLayout);
