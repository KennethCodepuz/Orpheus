import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';
import { usePlayback, usePlayer } from './PlayerProvider';
import { PlaylistArtwork } from './PlaylistArtwork';

export function MiniPlayer() {
  const { song, failed, setFullPlayerOpen } = usePlayer();
  const { loading, playing, currentTime, duration, toggle } = usePlayback();

  if (!song) return null;

  const progress = !failed && duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <Pressable onPress={() => setFullPlayerOpen(true)} accessibilityRole="button" accessibilityLabel={`Open player, ${song.title}`} style={styles.song}>
          <PlaylistArtwork playlistId={song.id} size={40} />
          <View style={styles.text}>
            <Text style={styles.title} numberOfLines={1}>
              {song.title}
            </Text>
            <Text style={[styles.artist, failed && styles.failed]} numberOfLines={1}>
              {failed ? "Couldn't play this song" : song.artist}
            </Text>
          </View>
        </Pressable>
        {loading && <ActivityIndicator size="small" color={colors.textSecondary} />}
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={failed ? 'Try again' : playing ? 'Pause' : 'Play'}
          hitSlop={12}
        >
          <Ionicons name={failed ? 'refresh' : playing ? 'pause' : 'play'} size={26} color={colors.textPrimary} />
        </Pressable>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { marginHorizontal: 8, marginBottom: 4, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.surfaceRaised },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 16, paddingVertical: 8 },
  song: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  artist: { color: colors.textSecondary, fontSize: 12 },
  failed: { color: colors.error },
  track: { height: 2, backgroundColor: colors.textMuted },
  fill: { height: 2, backgroundColor: colors.textPrimary },
});
