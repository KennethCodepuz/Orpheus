import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme';
import { ErrorBanner } from './ErrorBanner';
import { usePlayback, usePlayer } from './PlayerProvider';
import { PlaylistArtwork } from './PlaylistArtwork';
import { SeekBar } from './SeekBar';

export function FullPlayer() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { player, song, failed, retry, fullPlayerOpen, setFullPlayerOpen } = usePlayer();
  const { loading, playing, currentTime, duration, toggle } = usePlayback();

  if (!song || !fullPlayerOpen) return null;

  const onMinimize = () => setFullPlayerOpen(false);

  return (
    <Modal statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onMinimize}>
      <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
        <Pressable onPress={onMinimize} accessibilityRole="button" accessibilityLabel="Minimize player" hitSlop={12} style={styles.minimize}>
          <Ionicons name="chevron-down" size={28} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.cover}>
          <PlaylistArtwork playlistId={song.id} size={Math.min(width - 48, height * 0.4)} />
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {song.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {song.artist}
          </Text>
        </View>

        {failed && <ErrorBanner message="Couldn't play this song" onRetry={retry} />}

        <View style={styles.seekBar}>
          <SeekBar key={song.id} currentTime={currentTime} duration={failed ? 0 : duration} loading={loading} onSeek={(seconds) => player.seekTo(seconds)} />
        </View>

        <View style={styles.controls}>
          <Pressable disabled accessibilityRole="button" accessibilityLabel="Previous song" accessibilityState={{ disabled: true }} style={styles.disabled}>
            <Ionicons name="play-skip-back" size={32} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={toggle}
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pause' : 'Play'}
            style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
          >
            <Ionicons name={playing ? 'pause' : 'play'} size={32} color={colors.background} />
          </Pressable>
          <Pressable disabled accessibilityRole="button" accessibilityLabel="Next song" accessibilityState={{ disabled: true }} style={styles.disabled}>
            <Ionicons name="play-skip-forward" size={32} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  minimize: { alignSelf: 'flex-start', padding: 16 },
  cover: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  info: { gap: 4, paddingHorizontal: 24, paddingTop: 24 },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: 'bold' },
  artist: { color: colors.textSecondary, fontSize: 16 },
  seekBar: { paddingHorizontal: 24, paddingTop: 16 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 40, paddingTop: 16 },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.textPrimary,
  },
  disabled: { opacity: 0.3 },
  pressed: { opacity: 0.7 },
});
