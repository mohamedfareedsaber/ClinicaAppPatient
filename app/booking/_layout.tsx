import { Stack } from 'expo-router';

export default function BookingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }}>
      <Stack.Screen name="doctors" />
      <Stack.Screen name="doctor/[id]" />
      <Stack.Screen name="slot" />
      <Stack.Screen name="confirm" />
    </Stack>
  );
}
