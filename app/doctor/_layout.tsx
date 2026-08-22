import { Stack } from 'expo-router';

export default function DoctorStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }}>
      <Stack.Screen name="patient/[id]" />
      <Stack.Screen name="visit/[id]" />
      <Stack.Screen name="appointment/[id]" />
      <Stack.Screen name="prescriptions" />
      <Stack.Screen name="prescription/new" />
      <Stack.Screen name="prescription/[id]" />
    </Stack>
  );
}
