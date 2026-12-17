import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { SPACES } from '../constants/spaces';
import { useSpaceStore } from '../store/spaceStore';

/** Opens the area used last (Draft or Commander League). */
export default function Index() {
  const space = useSpaceStore((s) => s.space);
  const [hydrated, setHydrated] = useState(useSpaceStore.persist.hasHydrated());
  useEffect(() => useSpaceStore.persist.onFinishHydration(() => setHydrated(true)), []);
  if (!hydrated) return null;
  return <Redirect href={SPACES[space].href} />;
}
