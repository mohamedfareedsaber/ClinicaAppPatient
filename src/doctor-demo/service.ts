import type {
  Diagnosis,
  EmrSummary,
  FollowUp,
  MedicalRequest,
  Prescription,
  PrescriptionDetails
} from '@/api/types';
import { todayClinicDate } from '@/lib/clinicTime';

import {
  demoPatients,
  emrSummaryForPatient,
  patientDiagnoses,
  patientFollowUps,
  patientLabRequests,
  patientVisits,
  seedAppointments,
  seedVisitDetails,
  type DemoPatient,
  type DoctorAppointment,
  type NewPrescriptionInput
} from './seed';
import {
  allPrescriptions,
  prescriptionDetails,
  prescriptionsForPatient,
  useDoctorDemoStore
} from './store';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export interface DoctorDashboard {
  todayAppointments: DoctorAppointment[];
  upcomingAppointments: DoctorAppointment[];
  patientsCount: number;
  prescriptionsCount: number;
  pendingResultsCount: number;
}

export const doctorDemoService = {
  dashboard: async (): Promise<DoctorDashboard> => {
    await delay();
    const today = todayClinicDate();
    const upcoming = seedAppointments.filter((item) => item.status === 1);
    return {
      todayAppointments: upcoming.filter((item) => item.visitDate === today),
      upcomingAppointments: upcoming.filter((item) => item.visitDate >= today),
      patientsCount: demoPatients.length,
      prescriptionsCount: allPrescriptions().length,
      pendingResultsCount: demoPatients.reduce(
        (total, patient) => total + emrSummaryForPatient(patient.id).pendingResultsCount,
        0
      )
    };
  },

  appointments: async (scope: 'today' | 'upcoming' | 'past') => {
    await delay();
    const today = todayClinicDate();
    if (scope === 'today') {
      return seedAppointments.filter(
        (item) => item.visitDate === today && item.status === 1
      );
    }
    if (scope === 'upcoming') {
      return seedAppointments.filter(
        (item) => item.visitDate >= today && item.status === 1
      );
    }
    return seedAppointments.filter((item) => item.status === 3);
  },

  appointment: async (id: number) => {
    await delay();
    return seedAppointments.find((item) => item.id === id) ?? null;
  },

  patients: async (): Promise<DemoPatient[]> => {
    await delay();
    return demoPatients;
  },

  patient: async (id: number) => {
    await delay();
    return demoPatients.find((item) => item.id === id) ?? null;
  },

  patientSummary: async (patientId: number): Promise<EmrSummary> => {
    await delay();
    return emrSummaryForPatient(patientId);
  },

  patientVisits: async (patientId: number) => {
    await delay();
    return patientVisits[patientId] ?? [];
  },

  visit: async (visitId: number) => {
    await delay();
    return seedVisitDetails[visitId] ?? null;
  },

  patientPrescriptions: async (patientId: number) => {
    await delay();
    return prescriptionsForPatient(patientId);
  },

  prescriptions: async () => {
    await delay();
    return allPrescriptions().map(({ medicines, recommendation, followUpAfter, ...rest }) => ({
      ...rest,
      medicinesCount: medicines.length
    }));
  },

  prescription: async (id: number) => {
    await delay();
    return prescriptionDetails(id);
  },

  patientDiagnoses: async (patientId: number): Promise<Diagnosis[]> => {
    await delay();
    return patientDiagnoses[patientId] ?? [];
  },

  patientLabRequests: async (patientId: number): Promise<MedicalRequest[]> => {
    await delay();
    return patientLabRequests[patientId] ?? [];
  },

  patientFollowUps: async (patientId: number): Promise<FollowUp[]> => {
    await delay();
    return patientFollowUps[patientId] ?? [];
  },

  addPrescription: async (input: NewPrescriptionInput) => {
    await delay(240);
    return useDoctorDemoStore.getState().addPrescription(input);
  }
};

export type { DemoPatient, DoctorAppointment };
