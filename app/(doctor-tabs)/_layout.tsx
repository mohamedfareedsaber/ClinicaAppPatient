import { Redirect, Tabs } from 'expo-router';

import { doctorPortalEnabled } from '@/config/development';

export default function DoctorTabLayout() {
  if (!doctorPortalEnabled) {
    return <Redirect href="/(auth)/login" />;
  }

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
