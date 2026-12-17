import { TabCarousel, type CarouselPage } from '../../components/TabCarousel';
import DraftScreen from './draft';
import HistoryScreen from './storia';
import StatsScreen from './stats';

const PAGES: CarouselPage[] = [
  { key: 'draft', Screen: DraftScreen, title: 'Draft', icon: 'grid' },
  { key: 'stats', Screen: StatsScreen, title: 'Statistics', icon: 'stats-chart' },
  { key: 'storia', Screen: HistoryScreen, title: 'History', icon: 'time' },
];

/** Draft area: current draft, statistics and history. */
export default function DraftAreaLayout() {
  return <TabCarousel pages={PAGES} space="draft" storageKey="@nav/page" />;
}
