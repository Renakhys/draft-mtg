import { useQuery } from 'convex/react';
import { View } from 'react-native';
import { ActiveDraftView } from '../../components/ActiveDraftView';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { NewDraftView } from '../../components/NewDraftView';
import { api } from '../../../convex/_generated/api';

export default function DraftScreen() {
  const drafts = useQuery(api.drafts.list);
  const ready = drafts !== undefined;
  const activeDraft = (drafts ?? []).find((d) => !d.completed) ?? null;

  return (
    <View style={{ flex: 1 }}>
      {activeDraft ? <ActiveDraftView draft={activeDraft} /> : <NewDraftView />}
      <LoadingOverlay visible={!ready} />
    </View>
  );
}
