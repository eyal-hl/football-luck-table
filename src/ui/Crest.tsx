import { crestOf, teamName } from '../site/data.ts';

/** A club badge. Decoration beside the club's name unless `named`. */
export function Crest({ team, size, named = false }: { team: string; size: number; named?: boolean }) {
  return (
    <img
      src={crestOf(team)}
      alt={named ? teamName(team) : ''}
      title={named ? teamName(team) : undefined}
      width={size}
      height={size}
      style={{ objectFit: 'contain', flex: 'none' }}
    />
  );
}
