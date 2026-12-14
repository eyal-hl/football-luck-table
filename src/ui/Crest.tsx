import { crestOf, teamCode, teamName } from '../site/data.ts';

interface CrestProps {
  team: string;
  size: number;
  /** Say the club's name too. Leave out where the name is written beside it. */
  named?: boolean;
}

/** A club badge, or the club's three letters if we have no badge. */
export function Crest({ team, size, named = false }: CrestProps) {
  const url = crestOf(team);
  const name = named ? teamName(team) : undefined;
  const box = { width: size, height: size, flex: 'none' };
  if (!url)
    return (
      <span
        role={name ? 'img' : undefined}
        aria-label={name}
        aria-hidden={name ? undefined : true}
        title={name}
        style={{ ...box, display: 'grid', placeItems: 'center', fontSize: size * 0.42, fontWeight: 700, lineHeight: 1 }}
      >
        {teamCode(team)}
      </span>
    );
  return <img src={url} alt={name ?? ''} title={name} width={size} height={size} style={{ ...box, objectFit: 'contain' }} />;
}

/** The same inside a drawing: a badge on a white disc around the origin. */
export function CrestDisc({ team, radius, className }: { team: string; radius: number; className?: string }) {
  const url = crestOf(team);
  const r = radius * 0.68;
  return (
    <>
      <circle r={radius} fill="#fff" stroke="var(--ink)" />
      {url ? (
        <image className={className} href={url} x={-r} y={-r} width={2 * r} height={2 * r} />
      ) : (
        <text className={className} textAnchor="middle" dominantBaseline="central" fontSize={radius * 0.75} fontWeight={700}>
          {teamCode(team)}
        </text>
      )}
    </>
  );
}
