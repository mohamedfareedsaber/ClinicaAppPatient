import { create } from 'zustand';

import type { PrescriptionDetails } from '@/api/types';

import { createPrescriptionId, demoPatients, patientPrescriptions, seedPrescriptionDetails, type NewPrescriptionInput } from './seed';

export interface AddedPrescription extends PrescriptionDetails {
  patientId: number;
}

interface DoctorDemoState {
  addedPrescriptions: AddedPrescription[];
  addPrescription: (input: NewPrescriptionInput) => AddedPrescription;
  reset: () => void;
}

export const useDoctorDemoStore = create<DoctorDemoState>((set, get) => ({
  addedPrescriptions: [],

  addPrescription: (input) => {
    const id = createPrescriptionId();
    const medicines = input.medicines.map((medicine, index) => ({
      ...medicine,
      id: id * 10 + index + 1
    }));
    const created: AddedPrescription = {
      id,
      patientId: input.patientId,
      visitId: null,
      visitDate: input.visitDate,
      doctorName: 'د. سارة إبراهيم',
      medicinesCount: medicines.length,
      createdAt: new Date().toISOString(),
      recommendation: input.recommendation ?? null,
      followUpAfter: input.followUpAfter ?? null,
      medicines
    };
    set({ addedPrescriptions: [created, ...get().addedPrescriptions] });
    return created;
  },

  reset: () => set({ addedPrescriptions: [] })
}));

export function allPrescriptions(): AddedPrescription[] {
  const seeded = Object.values(seedPrescriptionDetails).map((item) => {
    const patientEntry = Object.entries(patientPrescriptions).find(([, list]) =>
      list.some((prescription) => prescription.id === item.id)
    );
    return {
      ...item,
      patientId: patientEntry ? Number(patientEntry[0]) : (demoPatients[0]?.id ?? 0)
    };
  });
  return [...useDoctorDemoStore.getState().addedPrescriptions, ...seeded];
}

export function prescriptionsForPatient(patientId: number) {
  return allPrescriptions()
    .filter((item) => item.patientId === patientId)
    .map(({ medicines, recommendation, followUpAfter, patientId: _patientId, ...rest }) => ({
      ...rest,
      medicinesCount: medicines.length
    }));
}

export function prescriptionDetails(id: number): AddedPrescription | null {
  return allPrescriptions().find((item) => item.id === id) ?? null;
}
