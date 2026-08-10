import { router } from 'expo-router';

export interface NotificationRouteData {
  type?: string;
  referenceId?: number | string | null;
  notificationId?: number | string | null;
}

function positiveNumber(value: NotificationRouteData[keyof NotificationRouteData]) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function openNotificationDestination(data: NotificationRouteData): boolean {
  const referenceId = positiveNumber(data.referenceId);

  if (
    ['reservation_confirmed', 'reservation_cancelled', 'reservation_reminder'].includes(
      data.type ?? ''
    ) &&
    referenceId
  ) {
    router.push(`/reservation/${referenceId}`);
    return true;
  }

  if (data.type === 'prescription_ready' && referenceId) {
    router.push(`/emr/prescription/${referenceId}`);
    return true;
  }

  if (data.type === 'report_ready' && referenceId) {
    router.push(`/emr/report/${referenceId}`);
    return true;
  }

  if (data.type === 'result_reviewed') {
    // The contract supplies resultId only, while the download API requires
    // requestId + resultId. Open the medical record safely until the backend
    // includes medicalRequestId in the payload or provides a result lookup.
    router.push('/(tabs)/emr');
    return true;
  }

  if (data.type === 'follow_up_due') {
    router.push('/emr/follow-ups');
    return true;
  }

  return false;
}
