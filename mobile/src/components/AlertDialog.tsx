import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentProps } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme';
import { PlaylistArtwork } from './PlaylistArtwork';

export type AlertContent = {
  title: string;
  message?: string;
  // Shows that playlist's cover next to the title.
  artworkId?: number;
  buttons: {
    text: string;
    onPress?: () => void;
    icon?: ComponentProps<typeof Ionicons>['name'];
    style?: 'primary' | 'cancel' | 'destructive';
  }[];
};

// Same idea as React Native's Alert.alert, which Android draws itself and can't be given our colors.
export function AlertDialog({ title, message, artworkId, buttons, onDismiss }: AlertContent & { onDismiss: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]} accessibilityViewIsModal>
          <View style={styles.header}>
            {artworkId !== undefined && <PlaylistArtwork playlistId={artworkId} size={56} />}
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
                {title}
              </Text>
              {message ? <Text style={styles.message}>{message}</Text> : null}
            </View>
          </View>
          {buttons.map(({ text, onPress, icon, style }) => {
            const color =
              style === 'primary' ? colors.background : style === 'destructive' ? colors.error : colors.textPrimary;
            return (
              <Pressable
                key={text}
                accessibilityRole="button"
                onPress={() => {
                  // Close first, so a button can open another dialog.
                  onDismiss();
                  onPress?.();
                }}
                style={({ pressed }) => [
                  styles.button,
                  (style === 'cancel' || style === 'primary') && styles.centered,
                  style === 'primary' && styles.primary,
                  pressed && styles.pressed,
                ]}
              >
                {icon && <Ionicons name={icon} size={24} color={color} />}
                <Text style={[styles.buttonText, { color }]}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surfaceRaised,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 20,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 16 },
  headerText: { flex: 1, gap: 4 },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: 'bold' },
  message: { color: colors.textSecondary, fontSize: 14 },
  button: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20 },
  centered: { justifyContent: 'center' },
  primary: { backgroundColor: colors.accent, borderRadius: 500, minHeight: 48, marginHorizontal: 20, marginBottom: 8 },
  pressed: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
