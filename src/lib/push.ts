import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { notificationService } from '@/api/services';
import { useSessionStore } from '@/store/session';

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

type NotificationsModule = typeof import('expo-notifications');
type NotificationRoutePayload = Record<string, unknown>;
type NotificationSubscription = { remove: () => void };

let notificationsPromise: Promise<NotificationsModule | null> | null = null;
let handlerConfigured = false;

async function loadNotifications(): Promise<NotificationsModule | null> {
  // Since SDK 53, importing the remote-push implementation itself logs a
  // runtime error in Expo Go on Android. Keep the native module completely
  // outside Expo Go while retaining it in development and store builds.
  if (isExpoGo) return null;

  notificationsPromise ??= import('expo-notifications').then((notifications) => {
    if (!handlerConfigured) {
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: true
        })
      });
      handlerConfigured = true;
    }
    return notifications;
  });

  return notificationsPromise;
}

export interface NotificationPermissionState {
  supported: boolean;
  enabled: boolean;
  permanentlyDenied: boolean;
}

export interface PushActivationResult {
  permissionGranted: boolean;
  tokenRegistered: boolean;
  requiresDevelopmentBuild: boolean;
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  const notifications = await loadNotifications();
  if (!notifications) {
    return {
      supported: false,
      enabled: false,
      permanentlyDenied: false
    };
  }

  const permission = await notifications.getPermissionsAsync();
  return {
    supported: true,
    enabled: permission.status === 'granted',
    permanentlyDenied: permission.status === 'denied' && !permission.canAskAgain
  };
}

export async function enablePushNotifications(): Promise<PushActivationResult> {
  // Expo Go cannot obtain or receive native remote-push tokens. Never report
  // a fake success: settings can tell the patient to use a development or
  // store build instead.
  if (isExpoGo) {
    return {
      permissionGranted: false,
      tokenRegistered: false,
      requiresDevelopmentBuild: true
    };
  }
  if (!Device.isDevice) {
    return {
      permissionGranted: false,
      tokenRegistered: false,
      requiresDevelopmentBuild: false
    };
  }

  const Notifications = await loadNotifications();
  if (!Notifications) {
    return {
      permissionGranted: false,
      tokenRegistered: false,
      requiresDevelopmentBuild: true
    };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('patient-updates', {
      name: 'تحديثات الملف الطبي | Medical record updates',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 80, 180],
      lightColor: '#1780B0'
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const permission =
    current.status === 'granted' ? current : await Notifications.requestPermissionsAsync();

  const enabled = permission.status === 'granted';
  await useSessionStore.getState().setNotificationsEnabled(enabled);
  if (!enabled) {
    return {
      permissionGranted: false,
      tokenRegistered: false,
      requiresDevelopmentBuild: false
    };
  }

  const token = await Notifications.getDevicePushTokenAsync();
  if (typeof token.data !== 'string' || !token.data.trim()) {
    throw new Error('Native push provider returned an invalid device token.');
  }
  const registration = await notificationService.registerToken(
    token.data,
    Platform.OS === 'ios' ? 'apns' : 'fcm'
  );
  if (registration.registered !== true) {
    throw new Error('The backend did not confirm push-token registration.');
  }
  return {
    permissionGranted: true,
    tokenRegistered: true,
    requiresDevelopmentBuild: false
  };
}

export async function subscribeToNotificationEvents(
  onReceived: () => void,
  onResponse: (data: NotificationRoutePayload) => void
): Promise<NotificationSubscription> {
  const Notifications = await loadNotifications();
  if (!Notifications) return { remove: () => undefined };

  const receivedSubscription = Notifications.addNotificationReceivedListener(onReceived);
  const responseSubscription = Notifications.addNotificationResponseReceivedListener(
    (response) => onResponse(response.notification.request.content.data)
  );
  const tokenSubscription = Notifications.addPushTokenListener((token) => {
    if (typeof token.data !== 'string') return;
    void notificationService
      .registerToken(token.data, Platform.OS === 'ios' ? 'apns' : 'fcm')
      .catch(() => undefined);
  });

  const lastResponse = await Notifications.getLastNotificationResponseAsync();
  if (lastResponse) {
    onResponse(lastResponse.notification.request.content.data);
  }

  return {
    remove: () => {
      receivedSubscription.remove();
      responseSubscription.remove();
      tokenSubscription.remove();
    }
  };
}
