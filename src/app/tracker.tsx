import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { resolveBackground, useLifeTrackerStore } from '../store/lifeTrackerStore';
import { DEFAULT_GAME_CONFIG } from '../types/lifeTracker';

export default function TrackerScreen() {
  const params = useLocalSearchParams<{
    p1?: string;
    p2?: string;
    p1Avatar?: string;
    p2Avatar?: string;
    p1Colors?: string;
    p2Colors?: string;
  }>();

  const session = useLifeTrackerStore(s => s.session);
  const startSessionWithPlayers = useLifeTrackerStore(s => s.startSessionWithPlayers);

  useEffect(() => {
    if (params.p1 && params.p2 && !session) {
      startSessionWithPlayers(DEFAULT_GAME_CONFIG, [
        {
          name: params.p1,
          background: resolveBackground(params.p1Avatar || undefined, params.p1Colors || undefined, 0),
        },
        {
          name: params.p2,
          background: resolveBackground(params.p2Avatar || undefined, params.p2Colors || undefined, 1),
        },
      ]);
    }
  }, []);

  return <View style={{ flex: 1, backgroundColor: '#0A0A0F' }} />;
}
