   import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getSongs, Song } from '../../api/client';
import { AddToPlaylistSheet } from '../../components/AddToPlaylistSheet';
import { AlertContent, AlertDialog } from '../../components/AlertDialog';
import { ErrorBanner } from '../../components/ErrorBanner';
import { usePlayer } from '../../components/PlayerProvider';
import { colors } from '../../theme';

export default function SearchScreen() {
  const { playSong } = usePlayer();
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  const [songToAdd, setSongToAdd] = useState<Song | null>(null);

  const reload = useCallback(async () => {
    setLoadFailed(false);
    try {
      setSongs(await getSongs());
    } catch (error) {
      console.log('Error:', error);
      setLoadFailed(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  function onRefresh() {
    setRefreshing(true);
    reload();
  }

  function openMenu(song: Song) {
    setAlert({
      title: song.title,
      message: song.artist,
      buttons: [
        { text: 'Add to playlist', icon: 'add-circle-outline', onPress: () => setSongToAdd(song) },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Text style={styles.heading}>Search</Text>

      {songs ? (
        <>
          {loadFailed && <ErrorBanner message="Couldn't refresh the songs" onRetry={reload} />}
          <FlatList
            data={songs}
            keyExtractor={(s) => String(s.id)}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <Pressable
                  onPress={() => playSong(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${item.title}`}
                  style={({ pressed }) => [styles.rowText, pressed && { opacity: 0.6 }]}
                >
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.artist} numberOfLines={1}>
                    {item.artist}
                  </Text>
                </Pressable>
                <Pressable onPress={() => openMenu(item)} accessibilityLabel={`More options for ${item.title}`} hitSlop={12}>
                  <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
                </Pressable>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.centered}>
                <Text style={styles.messageTitle}>No songs yet</Text>
              </View>
            }
            contentContainerStyle={styles.listContent}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        </>
      ) : loadFailed ? (
        <View style={styles.centered}>
          <View style={styles.message}>
            <Text style={styles.messageTitle}>{"Couldn't load the songs"}</Text>
            <Text style={styles.hint}>Check your connection and try again.</Text>
          </View>
          <Pressable onPress={reload} style={({ pressed }) => [styles.retryButton, pressed && { opacity: 0.7 }]}>
            <Text style={styles.retryButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ActivityIndicator style={styles.spinner} size="large" color={colors.accent} />
      )}

      {alert && <AlertDialog {...alert} onDismiss={() => setAlert(null)} />}
      {songToAdd && <AddToPlaylistSheet song={songToAdd} onDismiss={() => setSongToAdd(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  heading: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listContent: { flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  rowText: { flex: 1, gap: 2 },
  songTitle: { color: colors.textPrimary, fontSize: 16 },
  artist: { color: colors.textSecondary, fontSize: 14 },
  spinner: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 32 },
  message: { alignItems: 'center', gap: 8 },
  messageTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  hint: { color: colors.textSecondary, fontSize: 14, textAlign: 'center' },
  retryButton: { backgroundColor: colors.accent, borderRadius: 500, paddingHorizontal: 32, paddingVertical: 14 },
  retryButtonText: { color: '#000000', fontSize: 16, fontWeight: 'bold' },
});
