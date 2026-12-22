import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from './theme';

// Simple geometric icons drawn in SVG: no living being, no face (SPEC, manhaj rule).

export type IconName = 'speaker' | 'check' | 'star' | 'lock' | 'arrow' | 'dot' | 'review' | 'assemble' | 'moon' | 'house' | 'sun' | 'mic' | 'cross' | 'bolt' | 'menu';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  /** For the speaker: how many sound waves to draw (0–2), used for the "speaking" animation. */
  waves?: number;
};

export function Icon({ name, size = 28, color = colors.ink, waves = 2 }: Props) {
  const common = { width: size, height: size, viewBox: '0 0 24 24' } as const;
  switch (name) {
    case 'speaker':
      return (
        <Svg {...common}>
          <Path d="M3.5 9.2h3.6L12 5v14l-4.9-4.2H3.5z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth={1.2} />
          {waves >= 1 && (
            <Path d="M15 9.2a4 4 0 0 1 0 5.6" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          )}
          {waves >= 2 && (
            <Path d="M17.6 6.5a8 8 0 0 1 0 11" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          )}
        </Svg>
      );
    case 'check':
      return (
        <Svg {...common}>
          <Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'star':
      // Eight-pointed star (two overlapping squares), a classic geometric motif.
      return (
        <Svg {...common}>
          <Rect x={5.5} y={5.5} width={13} height={13} rx={1} fill={color} />
          <Rect x={5.5} y={5.5} width={13} height={13} rx={1} fill={color} transform="rotate(45 12 12)" />
        </Svg>
      );
    case 'lock':
      return (
        <Svg {...common}>
          <Path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
          <Rect x={5} y={10} width={14} height={10.5} rx={3} fill={color} />
        </Svg>
      );
    case 'arrow':
      // Points left: Arabic is read and written from right to left.
      return (
        <Svg {...common}>
          <Path d="M19 12H6M11 6.5L5.5 12l5.5 5.5" fill="none" stroke={color} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'review':
      // Two arrows chasing each other in a circle: « again ».
      return (
        <Svg {...common}>
          <Path d="M5 11a7 7 0 0 1 12.2-4.6" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
          <Path d="M19 13a7 7 0 0 1-12.2 4.6" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
          <Path d="M18.6 2.8v4.6h-4.6z" fill={color} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
          <Path d="M5.4 21.2v-4.6h4.6z" fill={color} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
        </Svg>
      );
    case 'assemble':
      // Three blocks side by side, joined by a line: letters put together.
      return (
        <Svg {...common}>
          <Path d="M3 15h18" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
          <Rect x={2.5} y={7} width={5.5} height={6} rx={1.5} fill={color} />
          <Rect x={9.25} y={7} width={5.5} height={6} rx={1.5} fill={color} />
          <Rect x={16} y={7} width={5.5} height={6} rx={1.5} fill={color} />
        </Svg>
      );
    case 'moon':
      // A crescent: a day of rest (paused streak day, A20).
      return (
        <Svg {...common}>
          <Path d="M15.5 3.5a8.5 8.5 0 1 0 5 14.2A7 7 0 0 1 15.5 3.5z" fill={color} />
        </Svg>
      );
    case 'house':
      // A flat-roofed house with a pointed arch door: the child's « maison des lettres » (A21).
      return (
        <Svg {...common}>
          <Path d="M3 10.5L12 3.5l9 7V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill={color} />
          <Path d="M9.2 21v-4.6c0-1.6 1.2-2.9 2.8-3.9 1.6 1 2.8 2.3 2.8 3.9V21z" fill={colors.surface} />
        </Svg>
      );
    case 'sun':
      // A sun with eight rays: one day of reading (lanterns come with the days, A21).
      return (
        <Svg {...common}>
          <Circle cx={12} cy={12} r={4.6} fill={color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <Rect key={a} x={11} y={1.6} width={2} height={4.4} rx={1} fill={color} transform={`rotate(${a} 12 12)`} />
          ))}
        </Svg>
      );
    // A61 — speaking and games
    case 'mic':
      return (
        <Svg {...common}>
          <Rect x={8.5} y={2.5} width={7} height={12} rx={3.5} fill={color} />
          <Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );
    case 'menu':
      return (
        <Svg {...common}>
          <Rect x={3} y={3} width={8} height={8} rx={2} fill={color} />
          <Rect x={13} y={3} width={8} height={8} rx={2} fill={color} />
          <Rect x={3} y={13} width={8} height={8} rx={2} fill={color} />
          <Rect x={13} y={13} width={8} height={8} rx={2} fill={color} />
        </Svg>
      );
    case 'cross':
      return (
        <Svg {...common}>
          <Path d="M6 6l12 12M18 6L6 18" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
        </Svg>
      );
    case 'bolt':
      return (
        <Svg {...common}>
          <Path d="M13.5 2L5 13.5h6L9.5 22 19 9.5h-6z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth={1} />
        </Svg>
      );
    case 'dot':
      return (
        <Svg {...common}>
          <Circle cx={12} cy={12} r={5} fill={color} />
        </Svg>
      );
  }
}
