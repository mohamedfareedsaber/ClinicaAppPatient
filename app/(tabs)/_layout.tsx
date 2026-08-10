import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{ headerShown: false, lazy: true }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="reservations" />
      <Tabs.Screen name="emr" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
