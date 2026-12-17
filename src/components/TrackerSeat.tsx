import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Seat } from '../lib/trackerLayout';

/**
 * Places a player's panel on its seat and rotates it to face that player.
 * Children are laid out at the seat's reading size (innerWidth × innerHeight).
 */
export function TrackerSeat({ seat, children, pointerEvents }: {
  seat: Seat;
  children: ReactNode;
  pointerEvents?: 'none' | 'box-none' | 'auto';
}) {
  const { left, top, width, height, rotate, innerWidth, innerHeight } = seat;
  return (
    <View pointerEvents={pointerEvents} style={{ position: 'absolute', left, top, width, height, overflow: 'hidden' }}>
      <View
        pointerEvents={pointerEvents}
        style={{
          position: 'absolute',
          width: innerWidth,
          height: innerHeight,
          left: (width - innerWidth) / 2,
          top: (height - innerHeight) / 2,
          transform: [{ rotate: `${rotate}deg` }],
        }}
      >
        {children}
      </View>
    </View>
  );
}
