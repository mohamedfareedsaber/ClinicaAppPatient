import { ApiError, errorCodes } from '@/api/errors';

/** Backend rejected an available-days `from`/`to` window. */
export function isBookingDateRangeError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (
    error.code === errorCodes.dateTooFar ||
    error.code === errorCodes.dateInPast
  ) {
    return true;
  }

  const message = error.message?.trim() ?? '';
  if (
    error.code === errorCodes.validation &&
    (/date/i.test(message) ||
      /تاريخ/i.test(message) ||
      /مدى/i.test(message) ||
      /غير صالح/i.test(message))
  ) {
    return true;
  }

  return (
    /مدى التاريخ/i.test(message) ||
    /date range/i.test(message) ||
    /greater than 60/i.test(message) ||
    /أكبر من 60/i.test(message) ||
    /غير صالح/i.test(message)
  );
}

type Translate = (
  key:
    | 'error'
    | 'networkError'
    | 'timeoutError'
    | 'tooManyAttempts'
    | 'patientCodeNotFound'
    | 'invalidMedicalCode'
    | 'serverError'
    | 'bookingDateRangeError'
    | 'dateTooFar'
    | 'dateInPast',
  vars?: Record<string, string | number>
) => string;

/** Map technical API errors to localized patient-facing copy. */
export function apiMessage(
  error: unknown,
  t: Translate,
  fallbackKey: 'error' = 'error'
): string {
  if (!(error instanceof ApiError)) {
    return t(fallbackKey);
  }

  if (error.code === errorCodes.network) return t('networkError');
  if (error.code === errorCodes.timeout) return t('timeoutError');
  if (error.code === errorCodes.tooManyAttempts || error.code === errorCodes.tooManyRequests) {
    return t('tooManyAttempts');
  }
  if (error.code === errorCodes.patientCodeNotFound || error.code === errorCodes.patientCodeInvalid) {
    return t('patientCodeNotFound');
  }
  if (error.code === errorCodes.dateTooFar) return t('dateTooFar');
  if (error.code === errorCodes.dateInPast) return t('dateInPast');

  const message = error.message?.trim();
  if (isBookingDateRangeError(error)) {
    return t('bookingDateRangeError');
  }
  if (
    error.code === errorCodes.server ||
    error.code === 'UNKNOWN_ERROR' ||
    error.code.startsWith('HTTP_5')
  ) {
    return t('serverError');
  }

  if (
    message &&
    (/unexpected error/i.test(message) ||
      /حدث خطأ/i.test(message) ||
      /غير متوقع/i.test(message) ||
      message === 'Request failed' ||
      message === 'Unknown API error')
  ) {
    return t('serverError');
  }

  return message || t(fallbackKey);
}
