import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

const paths = {
  layers: 'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  hash: 'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
  drop: 'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 14q0 2 2 3',
  remove: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  check: 'm5 12 4 4 10-10',
};

export function Icon({
  name,
  color,
  size = 20,
}: {
  name: keyof typeof paths;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={paths[name]}
        stroke={color}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Three isometric storage layers. The middle layer follows the saved color.
export function StorageArt({ color }: { color?: string }) {
  const tile = 'M32 63Q23 58 32 53L84 26Q90 23 96 26L148 53Q157 58 148 63L96 90Q90 93 84 90Z';
  return (
    <Svg width="100%" height="100%" viewBox="0 0 180 164" aria-hidden>
      <Defs>
        <LinearGradient id="edge">
          <Stop stopColor="#b6a8ff" />
          <Stop offset="0.5" stopColor="#9076fa" />
          <Stop offset="1" stopColor="#cec9ff" />
        </LinearGradient>
        <LinearGradient id="surface" x2="0.65" y2="1">
          <Stop stopColor="#ffffff" />
          <Stop offset="1" stopColor="#d8d3ff" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="90" cy="122" rx="60" ry="28" fill="#2812a0" opacity={0.28} />
      {[46, 23, 0].map((y) => (
        <G key={y} transform={`translate(0 ${y})`}>
          <Path
            d="M27.5 58v10q0 3 4.5 5l52 27q6 3 12 0l52-27q4.5-2 4.5-5V58Z"
            fill="url(#edge)"
          />
          <Path
            d={tile}
            fill={y === 0 ? 'url(#surface)' : y === 23 && color ? color : '#7963ef'}
            stroke="#ebe7ff"
            strokeWidth={1.4}
          />
          <Circle cx="139" cy="72" r="2" fill="white" />
          <Circle cx="132" cy="75.5" r="2" fill="white" />
        </G>
      ))}
      <G fill="#6044df" stroke="#f3f1ff" strokeWidth={2}>
        <Path d="M71 48v20a19 8 0 0 0 38 0V48Z" />
        <Path d="M71 58a19 8 0 0 0 38 0" />
        <Ellipse cx="90" cy="48" rx="19" ry="8" />
      </G>
      <Path
        d="M31 16q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10M153 109q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8"
        fill="white"
      />
      <Circle cx="143" cy="29" r="3" fill="#d2c7ff" />
      <Circle cx="18" cy="109" r="2.5" fill="#b9acff" />
    </Svg>
  );
}
