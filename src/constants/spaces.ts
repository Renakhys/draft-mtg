import type { Href } from 'expo-router';
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Space } from '../store/spaceStore';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** How each area is presented in the switcher, and where it starts. */
export const SPACES: Record<Space, { title: string; subtitle: string; icon: IconName; href: Href }> = {
  draft: { title: 'Draft', subtitle: 'Drafts, statistics and history', icon: 'layers', href: '/draft' },
  league: { title: 'Commander League', subtitle: 'Seasons, games and standings', icon: 'shield', href: '/league' },
};
