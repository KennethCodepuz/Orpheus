import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { formatTime } from '../format';
import { colors } from '../theme';

const SKIP_SECONDS = 10;

type Props = {
  currentTime: number;
  duration: number;
  loading: boolean;
  onSeek: (seconds: number) => void;
};

export function SeekBar({ currentTime, duration, loading, onSeek }: Props) {
  const [width, setWidth] = useState(0);
  const [dragTime, setDragTime] = useState<number | null>(null);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!loading) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => {
      pulse.stop();
      opacity.setValue(1);
    };
  }, [loading, opacity]);

  const canSeek = duration > 0 && width > 0;
  const shownTime = dragTime ?? currentTime;
  const progress = duration > 0 ? Math.min(shownTime / duration, 1) : 0;

  function timeAt(x: number) {
    return Math.min(Math.max(x / width, 0), 1) * duration;
  }

  return (
    <View>
      <View
        style={styles.touchArea}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => canSeek}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDragTime(timeAt(e.nativeEvent.locationX))}
        onResponderMove={(e) => setDragTime(timeAt(e.nativeEvent.locationX))}
        onResponderRelease={(e) => {
          onSeek(timeAt(e.nativeEvent.locationX));
          setDragTime(null);
        }}
        onResponderTerminate={() => setDragTime(null)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Song position"
        accessibilityState={{ busy: loading, disabled: !canSeek }}
        accessibilityValue={{ text: `${formatTime(shownTime)} of ${formatTime(duration)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (!canSeek) return;
          const step = e.nativeEvent.actionName === 'increment' ? SKIP_SECONDS : -SKIP_SECONDS;
          onSeek(Math.min(Math.max(currentTime + step, 0), duration));
        }}
      >
        <Animated.View style={[styles.track, { opacity }]} pointerEvents="none">
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </Animated.View>
        <View style={[styles.thumb, { left: progress * width - 6 }]} pointerEvents="none" />
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(shownTime)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: { height: 40, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.textMuted, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.textPrimary },
  thumb: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: colors.textPrimary },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.textSecondary, fontSize: 12 },
});
