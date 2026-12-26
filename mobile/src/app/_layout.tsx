import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { FullPlayer } from '../components/FullPlayer';
import { PlayerProvider } from '../components/PlayerProvider';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <PlayerProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      <FullPlayer />
    </PlayerProvider>
  );
}
