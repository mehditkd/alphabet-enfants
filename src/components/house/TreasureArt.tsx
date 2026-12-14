import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { LANTERN_PALETTES, NOUR_LIGHT } from '../../core/nour';
import type { LanternShape, MotifTint, Treasure } from '../../core/treasures';
import { PathDecor } from '../PathDecor';
import { colors } from '../theme';

// A21 — How a treasure looks: the geometric motifs of the path (PathDecor) and lanterns of four
// shapes. Geometry and light only: no living being, no face (SPEC, manhaj rule). A locked
// treasure is a quiet grey silhouette, so the child sees what is coming without any lock drama.

export const MOTIF_TINTS: Record<MotifTint, { face: string; edge: string }> = {
  primary: { face: colors.primary, edge: colors.primaryDark },
  teal: { face: colors.teal, edge: colors.tealDark },
  plum: { face: colors.plum, edge: colors.plumDark },
  clay: { face: colors.clay, edge: colors.clayDark },
  ocean: { face: colors.ocean, edge: colors.oceanDark },
  success: { face: colors.success, edge: colors.successDark },
};

type Paint = { metal: string; dark: string; light: string; glass: string; lit: boolean };

/** The gold flame and its soft halo, centred on the glass. */
function Flame({ cx, cy }: { cx: number; cy: number }) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={17} fill={NOUR_LIGHT.halo} opacity={0.45} />
      <Ellipse cx={cx} cy={cy + 2} rx={8} ry={12} fill={NOUR_LIGHT.flameOuter} />
      <Ellipse cx={cx} cy={cy + 4} rx={4.6} ry={7.5} fill={NOUR_LIGHT.flameInner} />
      <Ellipse cx={cx} cy={cy + 6} rx={2.2} ry={3.6} fill={NOUR_LIGHT.flameCore} />
    </G>
  );
}

function Hanger({ p }: { p: Paint }) {
  return (
    <G>
      <Circle cx={50} cy={8} r={5.5} fill="none" stroke={p.dark} strokeWidth={3} />
      <Line x1={50} y1={13} x2={50} y2={20} stroke={p.dark} strokeWidth={3} />
    </G>
  );
}

function RoundLantern({ p }: { p: Paint }) {
  return (
    <G>
      <Hanger p={p} />
      <Path d="M36 20 L64 20 L74 34 L26 34 Z" fill={p.metal} />
      <Rect x={24} y={32} width={52} height={5} rx={2.5} fill={p.dark} />
      <Circle cx={50} cy={72} r={32} fill={p.dark} />
      <Circle cx={50} cy={70} r={32} fill={p.metal} />
      <Circle cx={50} cy={70} r={24} fill={p.glass} />
      {p.lit && <Flame cx={50} cy={70} />}
      <Path d="M50 46 L50 94 M30 58 L70 58 M30 82 L70 82" stroke={p.metal} strokeWidth={3} opacity={0.7} />
      <Path d="M32 102 L68 102 L60 116 L40 116 Z" fill={p.metal} />
      <Circle cx={50} cy={124} r={5} fill={p.light} />
    </G>
  );
}

function TallLantern({ p }: { p: Paint }) {
  return (
    <G>
      <Hanger p={p} />
      <Polygon points="50,18 74,38 26,38" fill={p.metal} />
      <Rect x={28} y={40} width={44} height={72} rx={6} fill={p.dark} />
      <Rect x={28} y={36} width={44} height={72} rx={6} fill={p.metal} />
      <Rect x={35} y={43} width={30} height={58} rx={4} fill={p.glass} />
      {p.lit && <Flame cx={50} cy={74} />}
      <Path d="M35 62 L65 62 M35 84 L65 84" stroke={p.metal} strokeWidth={2.5} opacity={0.7} />
      <Rect x={24} y={108} width={52} height={9} rx={3} fill={p.dark} />
      <Polygon points="50,118 58,126 50,134 42,126" fill={p.light} />
    </G>
  );
}

function DomeLantern({ p }: { p: Paint }) {
  const window = 'M38 100 L38 66 C38 58 44 53 50 49 C56 53 62 58 62 66 L62 100 Z';
  return (
    <G>
      <Hanger p={p} />
      <Path d="M50 18 C60 26 74 32 72 46 L28 46 C26 32 40 26 50 18 Z" fill={p.metal} />
      <Circle cx={50} cy={19} r={3.5} fill={p.light} />
      <Rect x={30} y={48} width={40} height={60} rx={4} fill={p.dark} />
      <Rect x={30} y={44} width={40} height={60} rx={4} fill={p.metal} />
      <Path d={window} fill={p.glass} />
      {p.lit && <Flame cx={50} cy={78} />}
      <Rect x={25} y={104} width={50} height={9} rx={3} fill={p.dark} />
      <Path d="M36 113 L64 113 L56 124 L44 124 Z" fill={p.metal} />
    </G>
  );
}

function HexLantern({ p }: { p: Paint }) {
  return (
    <G>
      <Hanger p={p} />
      <Polygon points="50,20 66,32 34,32" fill={p.metal} />
      <Polygon points="50,34 78,50 78,98 50,114 22,98 22,50" fill={p.dark} transform="translate(0 4)" />
      <Polygon points="50,32 78,48 78,96 50,112 22,96 22,48" fill={p.metal} />
      <Polygon points="50,42 68,53 68,91 50,102 32,91 32,53" fill={p.glass} />
      {p.lit && <Flame cx={50} cy={72} />}
      <Path d="M50 42 L50 102" stroke={p.metal} strokeWidth={2.5} opacity={0.6} />
      <Polygon points="50,116 57,124 50,132 43,124" fill={p.light} />
    </G>
  );
}

const LANTERNS: Record<LanternShape, (props: { p: Paint }) => React.JSX.Element> = {
  round: RoundLantern,
  tall: TallLantern,
  dome: DomeLantern,
  hex: HexLantern,
};

type Props = {
  treasure: Treasure;
  /** Not owned yet: grey silhouette, no light. */
  locked?: boolean;
  /** Width of the drawing (dp). A lantern is 1.4 times taller than wide. */
  size?: number;
};

/** One treasure, drawn alone (tray, house, reveal). Hidden from screen readers: the parent labels it. */
export const TreasureArt = memo(function TreasureArt({ treasure, locked = false, size = 72 }: Props) {
  if (treasure.kind === 'motif') {
    const tint = MOTIF_TINTS[treasure.tint];
    return <PathDecor motif={treasure.motif} face={tint.face} edge={tint.edge} locked={locked} size={size} />;
  }
  const pal = LANTERN_PALETTES[treasure.color];
  const p: Paint = locked
    ? { metal: colors.locked, dark: colors.borderStrong, light: colors.border, glass: colors.surfaceSunk, lit: false }
    : { metal: pal.metal, dark: pal.metalDark, light: pal.metalLight, glass: pal.glass, lit: true };
  const Shape = LANTERNS[treasure.shape];
  const h = size * 1.4;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: h, opacity: locked ? 0.8 : 1 }}
    >
      <Svg width={size} height={h} viewBox="0 0 100 140">
        <Shape p={p} />
      </Svg>
    </View>
  );
});
