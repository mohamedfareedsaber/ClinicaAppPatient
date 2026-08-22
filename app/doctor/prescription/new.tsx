import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { useAppFeedback } from '@/components/AppFeedback';
import { AppHeader, PrimaryButton, Screen, Surface } from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { todayClinicDate } from '@/lib/clinicTime';
import { localizedName } from '@/lib/format';

export default function DoctorNewPrescriptionScreen() {
  const { patientId: patientIdParam } = useLocalSearchParams<{ patientId?: string }>();
  const initialPatientId = Number(patientIdParam);
  const { t, language } = useI18n();
  const feedback = useAppFeedback();
  const queryClient = useQueryClient();
  const patients = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: doctorDemoService.patients
  });

  const [selectedPatientId, setSelectedPatientId] = useState(
    Number.isFinite(initialPatientId) ? initialPatientId : 0
  );
  const [medicineName, setMedicineName] = useState('');
  const [dose, setDose] = useState('');
  const [frequency, setFrequency] = useState('');
  const [duration, setDuration] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedPatient = useMemo(
    () => patients.data?.find((item) => item.id === selectedPatientId),
    [patients.data, selectedPatientId]
  );

  const save = async () => {
    if (!selectedPatientId || !medicineName.trim() || busy) return;
    setBusy(true);
    try {
      const created = await doctorDemoService.addPrescription({
        patientId: selectedPatientId,
        visitDate: todayClinicDate(),
        recommendation: recommendation.trim() || undefined,
        medicines: [
          {
            medicineName: medicineName.trim(),
            doseText: dose.trim() || '—',
            frequencyText: frequency.trim() || '—',
            durationText: duration.trim() || '—',
            routeName: 'فموي',
            mealTimeName: null,
            notes: null
          }
        ]
      });
      await queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['doctor-prescriptions'] });
      await queryClient.invalidateQueries({ queryKey: ['doctor-patient-prescriptions', selectedPatientId] });
      feedback.success(t('doctorPrescriptionSaved'));
      router.replace(`/doctor/prescription/${created.id}` as never);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppHeader title={t('doctorAddPrescription')} subtitle={t('demoDataBadge')} />
      <View className="gap-4">
        <Surface className="gap-3 p-4">
          <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{t('doctorChoosePatient')}</Text>
          {patients.data?.map((patient) => {
            const selected = patient.id === selectedPatientId;
            return (
              <PrimaryButton
                key={patient.id}
                title={localizedName(patient.nameAr, patient.nameEn, language)}
                variant={selected ? 'primary' : 'outline'}
                onPress={() => setSelectedPatientId(patient.id)}
              />
            );
          })}
        </Surface>

        {selectedPatient ? (
          <Surface className="gap-3 p-4">
            <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
              {localizedName(selectedPatient.nameAr, selectedPatient.nameEn, language)}
            </Text>
            <Field label={t('doctorMedicineName')} value={medicineName} onChangeText={setMedicineName} />
            <Field label={t('doctorDose')} value={dose} onChangeText={setDose} />
            <Field label={t('doctorFrequency')} value={frequency} onChangeText={setFrequency} />
            <Field label={t('doctorDuration')} value={duration} onChangeText={setDuration} />
            <Field label={t('doctorRecommendations')} value={recommendation} onChangeText={setRecommendation} multiline />
            <PrimaryButton
              title={t('doctorSavePrescription')}
              disabled={busy || !medicineName.trim()}
              onPress={() => void save()}
            />
          </Surface>
        ) : null}
      </View>
    </Screen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  multiline = false
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <View>
      <Text className="mb-2 font-alexandria-medium text-[12px] text-ink-secondary">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        className="rounded-2xl border border-line/70 bg-elevated px-4 py-3 font-alexandria text-[14px] text-ink-primary"
      />
    </View>
  );
}
