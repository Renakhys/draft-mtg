import type { Player } from '../types/types';

/** Props for <Avatar> taken from a player's profile customization. */
export function avatarProps(player: Player | undefined) {
  const pc = player?.profile_customization;
  return {
    name: player?.name ?? '?',
    avatarUrl: pc?.avatar_url,
    cropX: pc?.crop_x,
    cropY: pc?.crop_y,
    cropScale: pc?.crop_scale,
    imgW: pc?.img_w,
    imgH: pc?.img_h,
  };
}
