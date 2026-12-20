import type { TilePattern } from "./tileStyles";

export function renderTilePattern(pattern: TilePattern, colors: string[]) {
  const firstColor = colors[0];
  const secondColor = colors[1] ?? firstColor;

  switch (pattern) {
    case "pulse":
      return (
        <>
          {[30, 48, 66].map((y, index) => (
            <path
              key={y}
              d={`M-5 ${y} H25 L35 ${y - 12} L46 ${y + 13} L57 ${y - 8} L66 ${y} H105`}
              fill="none"
              stroke={colors[index % colors.length]}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </>
      );
    case "envelope":
      return (
        <>
          <rect
            x="12"
            y="23"
            width="76"
            height="54"
            rx="8"
            fill={firstColor}
            opacity="0.55"
          />
          <path
            d="M14 30 L50 58 L86 30 M14 74 L39 51 M86 74 L61 51"
            fill="none"
            stroke={secondColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case "gmail": {
      const envelopes = [
        { x: -4, y: 6, r: -12 },
        { x: 40, y: -2, r: 8 },
        { x: 78, y: 14, r: -6 },
        { x: 14, y: 40, r: 10 },
        { x: 58, y: 38, r: -10 },
        { x: -6, y: 74, r: -6 },
        { x: 36, y: 72, r: 12 },
        { x: 76, y: 70, r: -8 },
      ];
      return (
        <>
          {envelopes.map(({ x, y, r }, index) => (
            <g
              key={index}
              transform={`translate(${x} ${y}) rotate(${r} 13 9)`}
              fill="none"
              stroke={colors[index % colors.length]}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            >
              <rect x="0" y="0" width="26" height="18" rx="3" />
              <path d="M1.5 2 L13 11 L24.5 2" />
            </g>
          ))}
        </>
      );
    }
    case "wave":
      return (
        <path
          d="M0 38 C18 18 32 51 50 35 C68 18 83 45 100 28 V100 H0Z"
          fill={firstColor}
        />
      );
    case "bubbles":
      return (
        <>
          <path
            d="M8 57 C8 40 21 29 38 29 C55 29 67 40 67 55 C67 72 54 83 38 83 L21 91 L24 77 C14 73 8 66 8 57Z"
            fill={firstColor}
            opacity="0.72"
          />
          <path
            d="M45 31 C45 18 56 10 71 10 C86 10 96 20 96 33 C96 45 87 53 76 56 L78 66 L65 57 C53 54 45 44 45 31Z"
            fill={secondColor}
            opacity="0.78"
          />
        </>
      );
    case "rings":
      return (
        <>
          {[18, 31, 44].map((radius, index) => (
            <circle
              key={radius}
              cx="72"
              cy="66"
              r={radius}
              fill="none"
              stroke={colors[index % colors.length]}
              strokeWidth="6"
            />
          ))}
        </>
      );
    case "camera":
      return (
        <>
          <defs>
            <linearGradient
              id="insta-tile-gradient"
              x1="0"
              y1="1"
              x2="1"
              y2="0"
            >
              {colors.map((color, index) => (
                <stop
                  key={index}
                  offset={index / (colors.length - 1)}
                  stopColor={color}
                />
              ))}
            </linearGradient>
          </defs>
          <g
            fill="none"
            stroke="url(#insta-tile-gradient)"
            strokeWidth="6"
            opacity="0.75"
          >
            <rect
              x="-22"
              y="52"
              width="62"
              height="62"
              rx="18"
              transform="rotate(-14 9 83)"
            />
            <circle cx="9" cy="83" r="14" transform="rotate(-14 9 83)" />
            <rect
              x="58"
              y="-18"
              width="58"
              height="58"
              rx="17"
              transform="rotate(12 87 11)"
            />
            <circle cx="87" cy="11" r="13" transform="rotate(12 87 11)" />
          </g>
          <circle cx="94" cy="86" r="5" fill="url(#insta-tile-gradient)" />
          <circle cx="12" cy="14" r="4" fill="url(#insta-tile-gradient)" />
        </>
      );
    case "notes": {
      const note = (dx: number, dy: number, color: string) => (
        <g transform={`translate(${dx} ${dy})`} fill={color}>
          <ellipse
            cx="26"
            cy="74"
            rx="13"
            ry="10"
            transform="rotate(-20 26 74)"
          />
          <rect x="35" y="22" width="6" height="52" rx="3" />
          <path d="M38 22 C52 26 66 30 68 48 C60 40 50 40 38 40Z" />
        </g>
      );
      return (
        <g transform="rotate(-8 50 50) translate(8 -6)">
          {note(-3, 2, colors[1])}
          {note(3, -2, colors[0])}
          <circle cx="82" cy="20" r="4" fill={colors[0]} />
          <circle cx="86" cy="22" r="4" fill={colors[1]} opacity="0.8" />
          <circle cx="8" cy="20" r="3" fill={colors[1]} />
        </g>
      );
    }
    case "feed":
      return (
        <g transform="rotate(-8 50 50)">
          {[8, 38, 68].map((y, index) => (
            <g key={y} transform={`translate(${index % 2 ? 10 : -4} ${y})`}>
              <circle cx="14" cy="10" r="7" fill={colors[1]} />
              <rect
                x="27"
                y="3"
                width="52"
                height="5"
                rx="2.5"
                fill={colors[0]}
              />
              <rect
                x="27"
                y="12"
                width="36"
                height="5"
                rx="2.5"
                fill={colors[0]}
              />
            </g>
          ))}
        </g>
      );
    case "controller":
      return (
        <>
          {[20, 40, 60, 80].map((position) => (
            <g key={position} stroke={firstColor} strokeWidth="2">
              <path d={`M${position} 0 V100`} />
              <path d={`M0 ${position} H100`} />
            </g>
          ))}
          <rect
            x="61"
            y="21"
            width="19"
            height="19"
            rx="4"
            fill={secondColor}
          />
          <rect
            x="21"
            y="61"
            width="19"
            height="19"
            rx="4"
            fill={secondColor}
          />
          <path
            d="M76 66 h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6 v-6 h6z"
            fill={secondColor}
          />
          <circle
            cx="29"
            cy="29"
            r="6"
            fill="none"
            stroke={secondColor}
            strokeWidth="4"
          />
        </>
      );
    case "ghosts":
      return (
        <>
          {[
            { x: -2, y: 6, s: 1, r: -12 },
            { x: 62, y: -6, s: 0.8, r: 14 },
            { x: 28, y: 48, s: 0.9, r: 8 },
            { x: 74, y: 56, s: 1.1, r: -10 },
            { x: -6, y: 78, s: 0.8, r: 12 },
          ].map(({ x, y, s, r }, index) => (
            <path
              key={index}
              d="M18 0 C28 0 36 8 36 22 V30 L40 38 L34 38 L30 44 L24 38 L18 44 L12 38 L6 44 L2 38 L-4 38 L0 30 V22 C0 8 8 0 18 0Z"
              transform={`translate(${x} ${y}) rotate(${r} 18 22) scale(${s})`}
              fill={index % 2 ? colors[0] : "none"}
              stroke={colors[0]}
              strokeWidth="3"
              strokeLinejoin="round"
              opacity="0.9"
            />
          ))}
        </>
      );
    case "play":
      return (
        <>
          <g transform="rotate(-14 20 80)">
            <rect
              x="-30"
              y="48"
              width="92"
              height="64"
              rx="18"
              fill={colors[0]}
            />
            <path d="M8 62 L8 98 L38 80Z" fill={colors[1]} />
          </g>
          <g transform="rotate(12 85 15)">
            <rect
              x="52"
              y="-22"
              width="70"
              height="48"
              rx="14"
              fill={colors[1]}
              opacity="0.85"
            />
            <path d="M80 -12 L80 16 L100 2Z" fill={colors[0]} />
          </g>
        </>
      );
    case "zigzag":
      return (
        <>
          <path
            d="M-5 80 L20 55 L40 70 L63 34 L80 48 L105 15"
            fill="none"
            stroke={firstColor}
            strokeWidth="13"
            strokeLinejoin="round"
          />
          <path
            d="M-5 100 L20 75 L40 90 L63 54 L80 68 L105 35"
            fill="none"
            stroke={secondColor}
            strokeWidth="7"
            strokeLinejoin="round"
          />
        </>
      );
    case "contrib": {
      const levels = [
        [0, 1, 3, 2, 0],
        [2, 0, 1, 3, 1],
        [3, 2, 0, 1, 2],
        [1, 3, 2, 0, 3],
        [0, 1, 3, 2, 1],
      ];
      return (
        <>
          {levels.flatMap((row, rowIndex) =>
            row.map((level, columnIndex) => (
              <rect
                key={`${rowIndex}-${columnIndex}`}
                x={columnIndex * 20 + 3}
                y={rowIndex * 20 + 3}
                width="15"
                height="15"
                rx="3.5"
                fill={colors[level]}
              />
            )),
          )}
        </>
      );
    }
    case "piston":
      return (
        <>
          <path
            d="M88 86 L14 24"
            stroke={colors[1]}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.55"
          />
          <circle
            cx="14"
            cy="24"
            r="14"
            fill="none"
            stroke={colors[1]}
            strokeWidth="8"
            opacity="0.8"
          />
          <circle cx="88" cy="86" r="42" fill={colors[0]} />
          <circle
            cx="88"
            cy="86"
            r="26"
            fill="none"
            stroke={colors[1]}
            strokeWidth="8"
          />
          <circle cx="88" cy="86" r="10" fill={colors[1]} />
        </>
      );
  }
}
