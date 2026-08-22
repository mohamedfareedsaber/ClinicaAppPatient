import type {
  Diagnosis,
  EmrSummary,
  FollowUp,
  MedicalRequest,
  Prescription,
  PrescriptionDetails,
  PrescriptionMedicine,
  Reservation,
  Visit,
  VisitDetails
} from '@/api/types';

export interface DemoPatient {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  mobileNumber: string;
  email: string | null;
  genderName: string;
  birthDate: string;
  age: number;
  cityName: string | null;
}

export interface DoctorAppointment extends Reservation {
  patientId: number;
  patientNameAr: string;
  patientNameEn: string;
  patientCode: string;
}

const doctorName = 'د. سارة إبراهيم';

export const demoPatients: DemoPatient[] = [
  {
    id: 101,
    code: 'PT-100245',
    nameAr: 'أحمد محمد علي',
    nameEn: 'Ahmed Mohamed Ali',
    mobileNumber: '01012345678',
    email: null,
    genderName: 'ذكر',
    birthDate: '2019-04-12',
    age: 6,
    cityName: 'القاهرة'
  },
  {
    id: 102,
    code: 'PT-100512',
    nameAr: 'مريم خالد حسن',
    nameEn: 'Mariam Khaled Hassan',
    mobileNumber: '01098765432',
    email: 'mariam@example.com',
    genderName: 'أنثى',
    birthDate: '2021-08-03',
    age: 4,
    cityName: 'الجيزة'
  },
  {
    id: 103,
    code: 'PT-100891',
    nameAr: 'يوسف عبد الرحمن',
    nameEn: 'Youssef Abd El-Rahman',
    mobileNumber: '01155667788',
    email: null,
    genderName: 'ذكر',
    birthDate: '2017-11-20',
    age: 8,
    cityName: 'القاهرة'
  },
  {
    id: 104,
    code: 'PT-101044',
    nameAr: 'ليان محمود سالم',
    nameEn: 'Layan Mahmoud Salem',
    mobileNumber: '01233445566',
    email: null,
    genderName: 'أنثى',
    birthDate: '2020-02-15',
    age: 5,
    cityName: 'الإسكندرية'
  }
];

export const seedAppointments: DoctorAppointment[] = [
  {
    id: 501,
    reservationCode: 'RSV-240501',
    doctorId: 2,
    doctorName,
    doctorImageUrl: null,
    specialtyName: 'أطفال',
    branchId: 32,
    branchName: 'فرع المعادي',
    branchAddress: 'شارع 9، المعادي',
    visitDate: '2026-08-22',
    fromTime: '10:00',
    toTime: '10:20',
    status: 1,
    statusName: 'مؤكد',
    notes: 'كough خفيف',
    canCancel: true,
    canReschedule: true,
    cancellationReason: null,
    createdAt: '2026-08-20T09:00:00Z',
    patientId: 101,
    patientNameAr: 'أحمد محمد علي',
    patientNameEn: 'Ahmed Mohamed Ali',
    patientCode: 'PT-100245'
  },
  {
    id: 502,
    reservationCode: 'RSV-240502',
    doctorId: 2,
    doctorName,
    doctorImageUrl: null,
    specialtyName: 'أطفال',
    branchId: 32,
    branchName: 'فرع المعادي',
    branchAddress: 'شارع 9، المعادي',
    visitDate: '2026-08-22',
    fromTime: '11:00',
    toTime: '11:20',
    status: 1,
    statusName: 'مؤكد',
    notes: null,
    canCancel: true,
    canReschedule: true,
    cancellationReason: null,
    createdAt: '2026-08-19T11:30:00Z',
    patientId: 102,
    patientNameAr: 'مريم خالد حسن',
    patientNameEn: 'Mariam Khaled Hassan',
    patientCode: 'PT-100512'
  },
  {
    id: 503,
    reservationCode: 'RSV-240503',
    doctorId: 2,
    doctorName,
    doctorImageUrl: null,
    specialtyName: 'أطفال',
    branchId: 32,
    branchName: 'فرع المعادي',
    branchAddress: 'شارع 9، المعادي',
    visitDate: '2026-08-25',
    fromTime: '09:30',
    toTime: '09:50',
    status: 1,
    statusName: 'مؤكد',
    notes: 'متابعة دورية',
    canCancel: true,
    canReschedule: true,
    cancellationReason: null,
    createdAt: '2026-08-18T08:00:00Z',
    patientId: 103,
    patientNameAr: 'يوسف عبد الرحمن',
    patientNameEn: 'Youssef Abd El-Rahman',
    patientCode: 'PT-100891'
  },
  {
    id: 504,
    reservationCode: 'RSV-240480',
    doctorId: 2,
    doctorName,
    doctorImageUrl: null,
    specialtyName: 'أطفال',
    branchId: 32,
    branchName: 'فرع المعادي',
    branchAddress: 'شارع 9، المعادي',
    visitDate: '2026-08-15',
    fromTime: '14:00',
    toTime: '14:20',
    status: 3,
    statusName: 'مكتمل',
    notes: null,
    canCancel: false,
    canReschedule: false,
    cancellationReason: null,
    createdAt: '2026-08-10T12:00:00Z',
    patientId: 104,
    patientNameAr: 'ليان محمود سالم',
    patientNameEn: 'Layan Mahmoud Salem',
    patientCode: 'PT-101044'
  }
];

export const seedVisits: Visit[] = [
  {
    id: 801,
    visitCode: 'V-2026-801',
    visitDate: '2026-08-15',
    visitTime: '14:00',
    doctorName,
    specialtyName: 'أطفال',
    branchName: 'فرع المعادي',
    status: 2,
    statusName: 'مكتمل',
    hasPrescription: true,
    hasLabRequests: true,
    hasRadRequests: false,
    hasReport: false
  },
  {
    id: 802,
    visitCode: 'V-2026-802',
    visitDate: '2026-08-01',
    visitTime: '10:30',
    doctorName,
    specialtyName: 'أطفال',
    branchName: 'فرع المعادي',
    status: 2,
    statusName: 'مكتمل',
    hasPrescription: true,
    hasLabRequests: false,
    hasRadRequests: false,
    hasReport: true
  }
];

export const seedVisitDetails: Record<number, VisitDetails> = {
  801: {
    ...(seedVisits[0] as Visit),
    complaint: 'سعال وارتفاع بسيط في الحرارة',
    diagnoses: [
      {
        id: 901,
        name: 'التهاب حلق حاد',
        icdCode: 'J02.9',
        isFinal: true,
        visitId: 801,
        visitDate: '2026-08-15',
        doctorName
      }
    ],
    prescriptions: [
      {
        id: 701,
        visitId: 801,
        visitDate: '2026-08-15',
        doctorName,
        medicinesCount: 2,
        createdAt: '2026-08-15T14:20:00Z'
      }
    ],
    labRequests: [
      {
        id: 601,
        type: 1,
        typeName: 'تحليل',
        visitId: 801,
        visitDate: '2026-08-15',
        doctorName,
        itemNames: ['CBC', 'CRP'],
        notes: null,
        requestedAt: '2026-08-15T14:15:00Z',
        resultsCount: 0,
        canUploadResult: true
      }
    ],
    radRequests: [],
    instructions: [
      {
        id: 602,
        type: 3,
        typeName: 'تعليمات',
        visitId: 801,
        visitDate: '2026-08-15',
        doctorName,
        itemNames: ['شرب سوائل دافئة', 'راحة 3 أيام'],
        notes: null,
        requestedAt: '2026-08-15T14:18:00Z',
        resultsCount: 0,
        canUploadResult: false
      }
    ],
    followUp: {
      id: 501,
      visitId: 801,
      visitDate: '2026-08-15',
      doctorName,
      followUpDate: '2026-08-25',
      followUpText: 'متابعة بعد التحاليل',
      notes: null,
      isDue: true
    }
  },
  802: {
    ...(seedVisits[1] as Visit),
    complaint: 'فحص دوري',
    diagnoses: [
      {
        id: 902,
        name: 'فحص طبي روتيني',
        icdCode: 'Z00.1',
        isFinal: true,
        visitId: 802,
        visitDate: '2026-08-01',
        doctorName
      }
    ],
    prescriptions: [
      {
        id: 702,
        visitId: 802,
        visitDate: '2026-08-01',
        doctorName,
        medicinesCount: 1,
        createdAt: '2026-08-01T10:45:00Z'
      }
    ],
    labRequests: [],
    radRequests: [],
    instructions: [],
    followUp: null
  }
};

export const seedPrescriptionDetails: Record<number, PrescriptionDetails> = {
  701: {
    id: 701,
    visitId: 801,
    visitDate: '2026-08-15',
    doctorName,
    medicinesCount: 2,
    createdAt: '2026-08-15T14:20:00Z',
    recommendation: 'الاستمرار على الأدوية حتى انتهاء المدة',
    followUpAfter: '10 أيام',
    medicines: [
      {
        id: 1,
        medicineName: 'Augmentin 457mg/5ml',
        doseText: '5 ml',
        frequencyText: 'مرتين يوميًا',
        durationText: '7 أيام',
        routeName: 'فموي',
        mealTimeName: 'بعد الأكل',
        notes: null
      },
      {
        id: 2,
        medicineName: 'Paracetamol 120mg/5ml',
        doseText: '7.5 ml',
        frequencyText: 'عند اللزوم',
        durationText: '3 أيام',
        routeName: 'فموي',
        mealTimeName: null,
        notes: 'عند ارتفاع الحرارة فقط'
      }
    ]
  },
  702: {
    id: 702,
    visitId: 802,
    visitDate: '2026-08-01',
    doctorName,
    medicinesCount: 1,
    createdAt: '2026-08-01T10:45:00Z',
    recommendation: 'مكمل غذائي يومي',
    followUpAfter: '3 أشهر',
    medicines: [
      {
        id: 3,
        medicineName: 'Vitamin D3 drops',
        doseText: '4 drops',
        frequencyText: 'مرة يوميًا',
        durationText: '30 يوم',
        routeName: 'فموي',
        mealTimeName: 'صباحًا',
        notes: null
      }
    ]
  }
};

export const patientVisits: Record<number, Visit[]> = {
  101: [seedVisits[1] as Visit],
  102: [],
  103: [],
  104: [seedVisits[0] as Visit]
};

export const patientDiagnoses: Record<number, Diagnosis[]> = {
  101: seedVisitDetails[802]!.diagnoses,
  104: seedVisitDetails[801]!.diagnoses
};

export const patientPrescriptions: Record<number, Prescription[]> = {
  101: seedVisitDetails[802]!.prescriptions,
  104: seedVisitDetails[801]!.prescriptions
};

export const patientLabRequests: Record<number, MedicalRequest[]> = {
  104: seedVisitDetails[801]!.labRequests
};

export const patientFollowUps: Record<number, FollowUp[]> = {
  104: [seedVisitDetails[801]!.followUp!]
};

export function emrSummaryForPatient(patientId: number): EmrSummary {
  const visits = patientVisits[patientId] ?? [];
  const prescriptions = patientPrescriptions[patientId] ?? [];
  const labs = patientLabRequests[patientId] ?? [];
  const followUps = patientFollowUps[patientId] ?? [];
  return {
    visitsCount: visits.length,
    prescriptionsCount: prescriptions.length,
    labRequestsCount: labs.length,
    radRequestsCount: 0,
    reportsCount: visits.some((visit) => visit.hasReport) ? 1 : 0,
    attachmentsCount: 0,
    pendingResultsCount: labs.filter((item) => item.resultsCount === 0).length,
    lastVisitDate: visits[0]?.visitDate ?? null,
    nextFollowUpDate: followUps[0]?.followUpDate ?? null
  };
}

export type NewPrescriptionInput = {
  patientId: number;
  visitDate: string;
  recommendation?: string;
  followUpAfter?: string;
  medicines: Omit<PrescriptionMedicine, 'id'>[];
};

let nextPrescriptionId = 800;

export function createPrescriptionId() {
  nextPrescriptionId += 1;
  return nextPrescriptionId;
}
