import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import type { DecorMotif } from '../core/path';
import { colors } from './theme';

// Geometric motifs standing beside the path, in the bends of the zigzag (A09a). Islamic
// geometry only: stars, rosettes, an arch, a tile. No living being, no face (SPEC, manhaj rule).
// Purely decorative: hidden from screen readers.

type Props = {
  motif: DecorMotif;
  /** Colours of the unit (face and 3D edge); a closed unit shows its motifs in grey. */
  face: string;
  edge: string;
  locked?: boolean;
  size?: number;
};

/** Points of a star polygon with `n` tips, in a 100 × 100 box. */
function starPoints(n: number, outer: number, inner: number, cx = 50, cy = 50): string {
  const pts: string[] = [];
  for (let i = 0; i < 2 * n; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const ROSETTE_OUTER = starPoints(12, 40, 30, 50, 46);
const ROSETTE_OUTER_EDGE = starPoints(12, 40, 30, 50, 52);
const ROSETTE_INNER = starPoints(12, 22, 16, 50, 46);
const SMALL_STAR = starPoints(8, 9, 4.5, 50, 46);

function Khatam({ face, edge, light, accent }: Colours) {
  // Eight-pointed star (two squares), thick like the nodes, with a lit centre.
  return (
    <G>
      <G transform="translate(0 6)">
        <Rect x={22} y={18} width={56} height={56} rx={5} fill={edge} />
        <Rect x={22} y={18} width={56} height={56} rx={5} fill={edge} transform="rotate(45 50 46)" />
      </G>
      <Rect x={22} y={18} width={56} height={56} rx={5} fill={face} />
      <Rect x={22} y={18} width={56} height={56} rx={5} fill={face} transform="rotate(45 50 46)" />
      <Circle cx={50} cy={46} r={17} fill={light} />
      <Polygon points={SMALL_STAR} fill={accent} />
    </G>
  );
}

function Arch({ face, edge, light, accent }: Colours) {
  // A pointed arch, like a window of a house of study, with a star in its light.
  const outer = 'M22 86 L22 44 C22 30 34 18 50 8 C66 18 78 30 78 44 L78 86 Z';
  const inner = 'M33 86 L33 48 C33 38 40 30 50 22 C60 30 67 38 67 48 L67 86 Z';
  return (
    <G>
      <Path d={outer} fill={edge} transform="translate(0 5)" />
      <Path d={outer} fill={face} />
      <Path d={inner} fill={light} />
      <Polygon points={starPoints(8, 9, 4.5, 50, 52)} fill={accent} />
      <Rect x={16} y={84} width={68} height={8} rx={3} fill={edge} />
    </G>
  );
}

function Rosette({ face, edge, light, accent }: Colours) {
  // Twelve-pointed rosette.
  return (
    <G>
      <Polygon points={ROSETTE_OUTER_EDGE} fill={edge} />
      <Polygon points={ROSETTE_OUTER} fill={face} />
      <Polygon points={ROSETTE_INNER} fill={light} />
      <Circle cx={50} cy={46} r={8} fill={accent} />
    </G>
  );
}

function Zellige({ face, edge, light, accent }: Colours) {
  // A square tile set on its point, with an eight-pointed star and four small corner squares.
  return (
    <G>
      <Rect x={20} y={22} width={60} height={60} rx={6} fill={edge} transform="rotate(45 50 52)" />
      <Rect x={20} y={16} width={60} height={60} rx={6} fill={face} transform="rotate(45 50 46)" />
      <Polygon points={starPoints(8, 20, 11, 50, 46)} fill={light} />
      <Circle cx={50} cy={46} r={5} fill={accent} />
      {[
        [50, 13],
        [83, 46],
        [50, 79],
        [17, 46],
      ].map(([x, y]) => (
        <Rect key={`${x}-${y}`} x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill={light} transform={`rotate(45 ${x} ${y})`} />
      ))}
    </G>
  );
}

type Colours = { face: string; edge: string; light: string; accent: string };

const MOTIFS: Record<DecorMotif, (c: Colours) => React.JSX.Element> = {
  khatam: Khatam,
  arch: Arch,
  rosette: Rosette,
  zellige: Zellige,
};

export const PathDecor = memo(function PathDecor({ motif, face, edge, locked = false, size = 96 }: Props) {
  const Motif = MOTIFS[motif];
  const c: Colours = locked
    ? { face: colors.locked, edge: colors.borderStrong, light: colors.surfaceSunk, accent: colors.border }
    : { face, edge, light: colors.goldSoft, accent: colors.gold };
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, opacity: locked ? 0.75 : 1 }}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Ellipse cx={50} cy={95} rx={30} ry={4} fill={colors.border} />
        <Motif {...c} />
      </Svg>
    </View>
  );
});
