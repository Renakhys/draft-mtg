import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ActiveDraftView } from '../../components/ActiveDraftView';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { NewDraftView } from '../../components/NewDraftView';
import { useDraftStore } from '../../store/draftStore';
import { usePlayerStore } from '../../store/playerStore';

export default function DraftScreen() {
  const { drafts, fetchDrafts } = useDraftStore();
  const { fetchPlayers } = usePlayerStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([fetchDrafts(), fetchPlayers()]).then(() => setReady(true));
  }, []);

  const activeDraft = drafts.find((d) => !d.completed) ?? null;

  return (
    <View style={{ flex: 1 }}>
      {activeDraft ? <ActiveDraftView draft={activeDraft} /> : <NewDraftView />}
      <LoadingOverlay visible={!ready} />
    </View>
  );
}
