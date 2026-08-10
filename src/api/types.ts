export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  fields: ApiFieldError[] | null;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T | null;
  error: ApiErrorBody | null;
  meta: PageMeta | null;
}

export interface PagedData<T> {
  items: T[];
  meta?: PageMeta;
}

export interface PatientProfile {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string | null;
  mobileNumber: string;
  email: string | null;
  gender: number;
  genderName: string;
  birthDate: string;
  age: number;
  nationalityName: string | null;
  cityName: string | null;
  tenantName: string;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  patient: PatientProfile;
}

export interface BindDeviceRequest {
  patientCode: string;
  deviceId: string;
  platform: string;
  deviceName?: string | null;
  osVersion?: string | null;
  appVersion: string;
  pushToken?: string | null;
}

export interface UpdateContactRequest {
  mobileNumber?: string;
  email?: string;
  cityId?: number;
  street?: string;
  buildingNumber?: string;
}

export interface Lookup {
  id: number;
  nameAr: string;
  nameEn: string;
}

export interface Branch {
  id: number;
  nameAr: string;
  nameEn: string;
  address: string | null;
  phone: string | null;
  cityName: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Doctor {
  id: number;
  nameAr: string;
  nameEn: string;
  specialtyName: string | null;
  degreeName: string | null;
  imageUrl: string | null;
  branchIds: number[];
  hasAvailability: boolean;
}

export interface WorkingDay {
  dayOfWeek: number;
  dayName: string;
  fromTime: string;
  toTime: string;
  slotDurationMinutes: number;
  maxCases: number;
}

export interface DoctorBranch {
  branchId: number;
  branchName: string;
  workingDays: WorkingDay[];
}

export interface DoctorDetails extends Doctor {
  about: string | null;
  branches: DoctorBranch[];
}

export interface AvailableDay {
  date: string;
  isWorkingDay: boolean;
  totalSlots: number;
  availableSlots: number;
  isFull: boolean;
}

export interface Slot {
  fromTime: string;
  toTime: string;
  isAvailable: boolean;
  unavailableReason: "booked" | "past" | "full" | "blocked" | null;
}

export interface DoctorSlots {
  doctorId: number;
  branchId: number;
  date: string;
  slotDurationMinutes: number;
  slots: Slot[];
}

export interface Reservation {
  id: number;
  reservationCode: string;
  doctorId: number;
  doctorName: string;
  doctorImageUrl: string | null;
  specialtyName: string | null;
  branchId: number;
  branchName: string;
  branchAddress: string | null;
  visitDate: string;
  fromTime: string;
  toTime: string;
  status: number;
  statusName: string;
  notes: string | null;
  canCancel: boolean;
  canReschedule: boolean;
  cancellationReason: string | null;
  createdAt: string;
}

export interface CreateReservationRequest {
  doctorId: number;
  branchId: number;
  visitDate: string;
  fromTime: string;
  toTime: string;
  notes?: string;
  idempotencyKey: string;
}

export interface EmrSummary {
  visitsCount: number;
  prescriptionsCount: number;
  labRequestsCount: number;
  radRequestsCount: number;
  reportsCount: number;
  attachmentsCount: number;
  pendingResultsCount: number;
  lastVisitDate: string | null;
  nextFollowUpDate: string | null;
}

export interface Visit {
  id: number;
  visitCode: string | null;
  visitDate: string;
  visitTime: string | null;
  doctorName: string;
  specialtyName: string | null;
  branchName: string;
  status: number;
  statusName: string;
  hasPrescription: boolean;
  hasLabRequests: boolean;
  hasRadRequests: boolean;
  hasReport: boolean;
}

export interface Diagnosis {
  id: number;
  name: string;
  icdCode: string | null;
  isFinal: boolean;
  visitId: number | null;
  visitDate: string | null;
  doctorName: string;
}

export interface Prescription {
  id: number;
  visitId: number | null;
  visitDate: string | null;
  doctorName: string;
  medicinesCount: number;
  createdAt: string;
}

export interface PrescriptionMedicine {
  id: number;
  medicineName: string;
  doseText: string;
  frequencyText: string;
  durationText: string;
  routeName: string | null;
  mealTimeName: string | null;
  notes: string | null;
}

export interface PrescriptionDetails extends Prescription {
  recommendation: string | null;
  followUpAfter: string | null;
  medicines: PrescriptionMedicine[];
}

export interface MedicalRequest {
  id: number;
  type: number;
  typeName: string;
  visitId: number | null;
  visitDate: string | null;
  doctorName: string;
  itemNames: string[];
  notes: string | null;
  requestedAt: string;
  resultsCount: number;
  canUploadResult: boolean;
}

export interface MedicalRequestItem {
  id: number;
  name: string;
  notes: string | null;
}

export interface RequestResult {
  id: number;
  medicalRequestId: number;
  fileName: string;
  extension: string;
  sizeBytes: number;
  note: string | null;
  reviewStatus: number;
  reviewStatusName: string;
  reviewNote: string | null;
  uploadedAt: string;
  canDelete: boolean;
  downloadUrl: string;
}

export interface MedicalRequestDetails extends MedicalRequest {
  items: MedicalRequestItem[];
  results: RequestResult[];
}

export interface PendingRequest {
  id: number;
  type: number;
  typeName: string;
  itemNames: string[];
  doctorName: string;
  visitDate: string | null;
  requestedAt: string;
  daysSinceRequest: number;
  resultsCount: number;
}

export interface FollowUp {
  id: number;
  visitId: number | null;
  visitDate: string | null;
  doctorName: string;
  followUpDate: string | null;
  followUpText: string;
  notes: string | null;
  isDue: boolean;
}

export interface VisitDetails extends Visit {
  complaint: string | null;
  diagnoses: Diagnosis[];
  prescriptions: Prescription[];
  labRequests: MedicalRequest[];
  radRequests: MedicalRequest[];
  instructions: MedicalRequest[];
  followUp: FollowUp | null;
}

export interface MedicalReport {
  id: number;
  title: string;
  visitId: number | null;
  visitDate: string | null;
  doctorName: string;
  createdAt: string;
}

export interface MedicalReportDetails extends MedicalReport {
  contentHtml: string;
  branchName: string;
}

export interface AttachmentFile {
  id: number;
  fileName: string;
  extension: string;
  sizeBytes: number;
  downloadUrl: string;
}

export interface Attachment {
  id: number;
  name: string;
  visitId: number | null;
  visitDate: string | null;
  uploadedBySelf: boolean;
  createdAt: string;
  files: AttachmentFile[];
}

export interface PatientNotification {
  id: number;
  title: string;
  body: string;
  type: string;
  referenceId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface CountResult {
  count: number;
}

export interface BooleanResult {
  unbound?: boolean;
  deleted?: boolean;
  registered?: boolean;
  updated?: number;
}

export interface UploadAsset {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
}
