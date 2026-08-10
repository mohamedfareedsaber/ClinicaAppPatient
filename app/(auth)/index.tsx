import { Redirect } from 'expo-router';

import { useSessionStore } from '@/store/session';

export default function AuthIndex() {
  const onboardingSeen = useSessionStore((state) => state.onboardingSeen);
  return <Redirect href={onboardingSeen ? '/(auth)/login' : '/(auth)/intro'} />;
}
