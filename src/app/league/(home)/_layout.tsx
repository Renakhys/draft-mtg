import { TabCarousel, type CarouselPage } from '../../../components/TabCarousel';
import GamesScreen from './games';
import StandingsScreen from './index';
import PlayersScreen from './players';

const PAGES: CarouselPage[] = [
  { key: 'standings', Screen: StandingsScreen, title: 'Standings', icon: 'trophy' },
  { key: 'games', Screen: GamesScreen, title: 'Games', icon: 'list' },
  { key: 'players', Screen: PlayersScreen, title: 'Players', icon: 'people' },
];

/** Commander League area: standings of the current season, games played, players. */
export default function LeagueHomeLayout() {
  return <TabCarousel pages={PAGES} space="league" storageKey="@nav/league-page" />;
}
