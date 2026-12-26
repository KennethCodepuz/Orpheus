import { AudioPlayer, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { Song, songAudioUrl } from '../api/client';

type PlayerContextValue = {
  player: AudioPlayer;
  song: Song | null;
  failed: boolean;
  wantsToPlay: boolean;
  fullPlayerOpen: boolean;
  setFullPlayerOpen: (open: boolean) => void;
  playSong: (song: Song) => void;
  retry: () => void;
  pause: () => void;
  resume: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null);
  const [song, setSong] = useState<Song | null>(null);
  const [failed, setFailed] = useState(false);
  const [wantsToPlay, setWantsToPlay] = useState(false);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(
      (error) => console.log('Error:', error),
    );
  }, []);

  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (!status.error) return;
      console.log('Error:', status.error);
      setFailed(true);
    });
    return () => subscription.remove();
  }, [player]);

  function start(nextSong: Song) {
    setSong(nextSong);
    setFailed(false);
    setWantsToPlay(true);
    player.replace(songAudioUrl(nextSong.id));
    player.play();
    player.setActiveForLockScreen(true, { title: nextSong.title, artist: nextSong.artist });
  }

  function pause() {
    setWantsToPlay(false);
    player.pause();
  }

  async function resume() {
    setWantsToPlay(true);
    const finished = player.duration > 0 && player.currentTime >= player.duration - 0.25;
    if (finished) await player.seekTo(0);
    player.play();
  }

  function playSong(nextSong: Song) {
    setFullPlayerOpen(true);
    if (nextSong.id !== song?.id || failed) start(nextSong);
    else if (!player.playing) resume();
  }

  return (
    <PlayerContext.Provider
      value={{
        player,
        song,
        failed,
        wantsToPlay,
        fullPlayerOpen,
        setFullPlayerOpen,
        playSong,
        retry: () => song && start(song),
        pause,
        resume,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used inside PlayerProvider');
  return context;
}

export function usePlayback() {
  const { player, failed, wantsToPlay, retry, pause, resume } = usePlayer();
  const status = useAudioPlayerStatus(player);

  const loading = !failed && (status.isBuffering || !status.isLoaded);
  const playing = !failed && (loading ? wantsToPlay : status.playing);
  const duration = Number.isFinite(status.duration) ? status.duration : 0;

  const toggle = failed ? retry : playing ? pause : resume;

  return { loading, playing, duration, currentTime: status.currentTime, toggle };
}
