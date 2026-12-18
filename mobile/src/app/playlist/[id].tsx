import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addSong, deleteSong, getPlaylist, PlaylistDetail, Song } from '../../api/client';
import { AlertContent, AlertDialog } from '../../components/AlertDialog';
import { FormDialog } from '../../components/FormDialog';
import { PlaylistArtwork } from '../../components/PlaylistArtwork';
import { colors } from '../../theme';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = Number(id);
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);

  async function reload() {
    setPlaylist(await getPlaylist(playlistId));
  }

  useEffect(() => {
    reload();
  }, [playlistId]);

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
            await deleteSong(song.id);
            await reload();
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

      {playlist && (
        <FlatList
          data={playlist.songs}
          keyExtractor={(s) => String(s.id)}
          ListHeaderComponent={
            <View>
              <View style={styles.cover}>
                <PlaylistArtwork playlistId={playlist.id} size={220} />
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
      )}

      {showAddDialog && (
        <FormDialog
          title="Add song"
          fields={[{ label: 'Title', maxLength: 50 }, { label: 'Artist', maxLength:50 }]}
          confirmLabel="Add"
          onDismiss={() => setShowAddDialog(false)}
          onConfirm={async ([title, artist]) => {
            setShowAddDialog(false);
            await addSong(playlistId, title, artist);
            await reload();
          }}
        />
      )}

      {alert && <AlertDialog {...alert} onDismiss={() => setAlert(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { padding: 16, alignSelf: 'flex-start' },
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
