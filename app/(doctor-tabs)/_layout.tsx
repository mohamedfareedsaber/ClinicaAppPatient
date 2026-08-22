import { Tabs } from 'expo-router';

export default function DoctorTabLayout() {
  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{ headerShown: false, lazy: true }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="appointments" />
      <Tabs.Screen name="patients" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
