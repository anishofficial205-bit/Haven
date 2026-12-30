import { Character, type CharacterName } from '@/components/Character';
import { AVATAR_COUNT } from '@/config';
import type { GlowTone } from '@/theme';

/** The colour that suits each avatar, in id order. */
const TONES: GlowTone[] = [
  'orange',
  'pink',
  'mint',
  'peri',
  'lilac',
  'orange',
  'peri',
  'pink',
  'orange',
  'mint',
  'orange',
  'lilac',
];

/** Avatar ids are 1-based and stored in the database, so keep the order. */
const known = (id: number) => (id >= 1 && id <= AVATAR_COUNT ? id : 1);
export const avatarArt = (id: number) => `face-${known(id)}` as CharacterName;
export const avatarTone = (id: number) => TONES[known(id) - 1];

type Props = {
  /** 1 to 12 */
  id: number;
  size?: number;
};

export function Avatar({ id, size = 56 }: Props) {
  return <Character name={avatarArt(id)} size={size} />;
}
