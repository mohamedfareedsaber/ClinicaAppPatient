import { Stack } from 'expo-router';

export default function EmrLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }}>
      <Stack.Screen name="visits" />
      <Stack.Screen name="visit/[id]" />
      <Stack.Screen name="prescriptions" />
      <Stack.Screen name="prescription/[id]" />
      <Stack.Screen name="requests" />
      <Stack.Screen name="request/[id]" />
      <Stack.Screen name="diagnoses" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="report/[id]" />
      <Stack.Screen name="attachments" />
      <Stack.Screen name="follow-ups" />
      <Stack.Screen name="instructions" />
    </Stack>
  );
}
