import { createContext, useContext } from 'react';

export interface TabBarState {
  /** Space the floating tab bar covers at the bottom of a page (safe area included). */
  bottomSpace: number;
  /** Slide the bar away, e.g. while a page shows its own bottom sheet. */
  setHidden: (hidden: boolean) => void;
}

export const TabBarContext = createContext<TabBarState>({ bottomSpace: 0, setHidden: () => {} });

/** The floating tab bar's footprint and visibility, for pages inside the tab carousel. */
export const useTabBar = () => useContext(TabBarContext);
