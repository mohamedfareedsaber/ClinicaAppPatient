export const errorCodes = {
  network: "NETWORK_ERROR",
  timeout: "TIMEOUT",
  patientCodeInvalid: "PATIENT_CODE_INVALID",
  patientCodeNotFound: "PATIENT_CODE_NOT_FOUND",
  deviceAlreadyBound: "DEVICE_ALREADY_BOUND",
  deviceNotBound: "DEVICE_NOT_BOUND",
  deviceRevoked: "DEVICE_REVOKED",
  patientInactive: "PATIENT_INACTIVE",
  tokenExpired: "TOKEN_EXPIRED",
  unauthorized: "UNAUTHORIZED",
  forbidden: "FORBIDDEN",
  notFound: "NOT_FOUND",
  validation: "VALIDATION_ERROR",
  patientIdNotAllowed: "PATIENT_ID_NOT_ALLOWED",
  appVersionTooOld: "APP_VERSION_TOO_OLD",
  slotNotAvailable: "SLOT_NOT_AVAILABLE",
  duplicateReservation: "DUPLICATE_RESERVATION",
  overlappingReservation: "OVERLAPPING_RESERVATION",
  maxActiveReservations: "MAX_ACTIVE_RESERVATIONS",
  dateInPast: "DATE_IN_PAST",
  dateTooFar: "DATE_TOO_FAR",
  doctorNotWorking: "DOCTOR_NOT_WORKING",
  dayFull: "DAY_FULL",
  reservationNotCancellable: "RESERVATION_NOT_CANCELLABLE",
  cancelWindowPassed: "CANCEL_WINDOW_PASSED",
  rescheduleLimitReached: "RESCHEDULE_LIMIT_REACHED",
  fileTooLarge: "FILE_TOO_LARGE",
  fileTypeNotAllowed: "FILE_TYPE_NOT_ALLOWED",
  maxResultsReached: "MAX_RESULTS_REACHED",
  requestNotAcceptingResults: "REQUEST_NOT_ACCEPTING_RESULTS",
  resultAlreadyReviewed: "RESULT_ALREADY_REVIEWED",
  tooManyAttempts: "TOO_MANY_ATTEMPTS",
  tooManyRequests: "TOO_MANY_REQUESTS",
  server: "SERVER_ERROR",
  serviceUnavailable: "SERVICE_UNAVAILABLE",
} as const;

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
    public readonly fields?: { field: string; message: string }[],
    public readonly retryAfter?: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
