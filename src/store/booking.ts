import * as Crypto from 'expo-crypto';
import { create } from 'zustand';

import type { Doctor, DoctorBranch, Slot } from '@/api/types';

interface BookingState {
  doctor: Doctor | null;
  branch: DoctorBranch | null;
  date: string | null;
  slot: Slot | null;
  notes: string;
  idempotencyKey: string;
  rescheduleReservationId: number | null;
  setDoctor: (doctor: Doctor) => void;
  setBranch: (branch: DoctorBranch) => void;
  setDate: (date: string) => void;
  clearDate: () => void;
  setSlot: (slot: Slot) => void;
  setNotes: (notes: string) => void;
  startReschedule: (reservationId: number, doctor: Doctor, branch: DoctorBranch) => void;
  reset: () => void;
}

const initial = () => ({
  doctor: null,
  branch: null,
  date: null,
  slot: null,
  notes: '',
  idempotencyKey: Crypto.randomUUID(),
  rescheduleReservationId: null
});

export const useBookingStore = create<BookingState>((set) => ({
  ...initial(),
  setDoctor: (doctor) => set({ doctor, branch: null, date: null, slot: null }),
  setBranch: (branch) => set({ branch, date: null, slot: null }),
  setDate: (date) => set({ date, slot: null }),
  clearDate: () => set({ date: null, slot: null }),
  setSlot: (slot) => set({ slot }),
  setNotes: (notes) => set({ notes }),
  startReschedule: (rescheduleReservationId, doctor, branch) =>
    set({
      doctor,
      branch,
      date: null,
      slot: null,
      notes: '',
      idempotencyKey: Crypto.randomUUID(),
      rescheduleReservationId
    }),
  reset: () => set(initial())
}));
