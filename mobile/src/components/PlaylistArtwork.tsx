import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';

// Gradient pairs picked per playlist id, so each playlist keeps the same cover.
const coverGradients: [string, string][] = [
  ['#4A3AFF', '#8FD3C9'],
  ['#6B3FA0', '#2E1A47'],
  ['#B23A2E', '#4A1410'],
  ['#1E7A4C', '#0E2E20'],
  ['#2A5DA8', '#101C33'],
];

export function PlaylistArtwork({ playlistId, size }: { playlistId: number; size: number }) {
  const gradient = coverGradients[playlistId % coverGradients.length];
  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name="musical-note" size={size * 0.4} color="#FFFFFF" />
    </LinearGradient>
  );
}
