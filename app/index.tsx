import { Redirect } from 'expo-router';

import { useSessionStore } from '@/store/session';

export default function Index() {
  const accessToken = useSessionStore((state) => state.accessToken);
  const identityConfirmationPending = useSessionStore(
    (state) => state.identityConfirmationPending
  );

  if (!accessToken) {
    return <Redirect href="/(auth)" />;
  }

  if (identityConfirmationPending) {
    return <Redirect href="/identity-confirm" />;
  }

  return <Redirect href="/(tabs)" />;
}
