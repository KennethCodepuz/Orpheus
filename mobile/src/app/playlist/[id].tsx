import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addSong, ApiError, deleteSong, getPlaylist, PlaylistDetail, Song } from '../../api/client';
import { AlertContent, AlertDialog } from '../../components/AlertDialog';
import { ErrorBanner } from '../../components/ErrorBanner';
import { FormDialog } from '../../components/FormDialog';
import { PlaylistArtwork } from '../../components/PlaylistArtwork';
import { colors } from '../../theme';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = Number(id);
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loadError, setLoadError] = useState<'deleted' | 'failed' | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [alert, setAlert] = useState<AlertContent | null>(null);

  async function reload() {
    setLoadError(null);
    try {
      setPlaylist(await getPlaylist(playlistId));
    } catch (error) {
      console.log('Error:', error);
      setLoadError(error instanceof ApiError && error.status === 404 ? 'deleted' : 'failed');
    }
  }

  useEffect(() => {
    reload();
  }, [playlistId]);

  async function handleAddSong(title: string, artist: string) {
    setAdding(true);
    setAddError('');
    try {
      await addSong(playlistId, title, artist);
      await reload();
      setShowAddDialog(false);
    } catch (error) {
      console.log('Error:', error);
      if (error instanceof ApiError && error.status === 404) {
        setShowAddDialog(false);
        setLoadError('deleted');
      } else {
        setAddError(messageFor(error));
      }
    } finally {
      setAdding(false);
    }
  }

  function openMenu(song: Song) {
    setAlert({
      title: song.title,
      message: song.artist,
      buttons: [
        {
          text: 'Remove from playlist',
          icon: 'remove-circle-outline',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteSong(song.id);
              await reload();
            } catch (error) {
              console.log('Error:', error);
              setAlert({
                title: `Couldn't remove ${song.title}`,
                message: messageFor(error),
                buttons: [{ text: 'OK', style: 'primary' }],
              });
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable onPress={() => router.back()} accessibilityLabel="Back" style={styles.back} hitSlop={12}>
        <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
      </Pressable>

      {loadError === 'deleted' ? (
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>This playlist was deleted</Text>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.errorButton, pressed && { opacity: 0.7 }]}>
            <Text style={styles.errorButtonText}>Go back</Text>
          </Pressable>
        </View>
      ) : playlist ? (
        <>
          {loadError && <ErrorBanner message="Couldn't refresh this playlist" onRetry={reload} />}
          <FlatList
            data={playlist.songs}
            keyExtractor={(s) => String(s.id)}
            ListHeaderComponent={
              <View>
                <View style={styles.cover}>
                  <PlaylistArtwork playlistId={playlist.id} size={180} />
                </View>
                <Text style={styles.title}>{playlist.name}</Text>
                <View style={styles.meta}>
                  <Text style={styles.subtitle}>Playlist • {playlist.songs.length} songs</Text>
                  <Pressable style={styles.addButton} onPress={() => setShowAddDialog(true)}>
                    <Ionicons name="add" size={18} color={colors.background} />
                    <Text style={styles.addButtonText}>Add song</Text>
                  </Pressable>
                </View>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {item.artist}
                  </Text>
                </View>
                <Pressable onPress={() => openMenu(item)} accessibilityLabel={`More options for ${item.title}`} hitSlop={12}>
                  <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
                </Pressable>
              </View>
            )}
          />
        </>
      ) : loadError ? (
        <View style={styles.centered}>
          <View style={styles.errorText}>
            <Text style={styles.errorTitle}>Couldn't load this playlist</Text>
            <Text style={styles.errorHint}>Check your connection and try again.</Text>
          </View>
          <Pressable onPress={reload} style={({ pressed }) => [styles.errorButton, pressed && { opacity: 0.7 }]}>
            <Text style={styles.errorButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ActivityIndicator style={styles.spinner} size="large" color={colors.accent} />
      )}

      {showAddDialog && (
        <FormDialog
          title="Add song"
          fields={[{ label: 'Title', maxLength: 50 }, { label: 'Artist', maxLength:50 }]}
          confirmLabel="Add"
          onDismiss={() => {
            setShowAddDialog(false);
            setAddError('');
          }}
          onConfirm={([title, artist]) => handleAddSong(title, artist)}
          disabled={adding}
          errorMessage={addError}
        />
      )}

      {alert && <AlertDialog {...alert} onDismiss={() => setAlert(null)} />}
    </SafeAreaView>
  );
}

function messageFor(error: unknown) {
  return error instanceof ApiError ? error.message : "Couldn't reach the server. Check your connection and try again.";
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { padding: 16, alignSelf: 'flex-start' },
  spinner: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 32 },
  errorText: { alignItems: 'center', gap: 8 },
  errorTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  errorHint: { color: colors.textSecondary, fontSize: 14, textAlign: 'center' },
  errorButton: { backgroundColor: colors.accent, borderRadius: 500, paddingHorizontal: 32, paddingVertical: 14 },
  errorButtonText: { color: '#000000', fontSize: 16, fontWeight: 'bold' },
  cover: { alignItems: 'center' },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: 'bold', paddingHorizontal: 16, paddingTop: 24 },
  meta: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 },
  subtitle: { flex: 1, color: colors.textSecondary, fontSize: 14 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: { color: colors.background, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 },
  rowText: { flex: 1, gap: 2 },
  songTitle: { color: colors.textPrimary, fontSize: 16 },
});
