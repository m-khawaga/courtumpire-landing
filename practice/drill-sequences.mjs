// Contacts: [seconds, hitter (empty on second bounce), [x, ground y, height], bounce fraction (0 = volley next), feed type].
// The last waypoint controls the outgoing ball after the final visible hit.
import { ease, lerp } from './drill-motion.mjs?v=advanced1';
export const drills = {
  'crosscourt-rally': {
    duration: 23.2,
    art: [0, 1, 3, 4, 5, 6, 8, 15, 16, 17],
    roles: { A: 'near', B: 'far' },
    shots: [
      [1.2, 'A', [342, 478, 54], 0.81, 'drop'],
      [3.8, 'B', [106, 89, 49], 0.72],
      [6.1, 'A', [342, 478, 54], 0.81],
      [8.4, 'B', [106, 89, 49], 0.72],
      [10.7, 'A', [342, 478, 54], 0.81],
      [13, 'B', [106, 89, 49], 0.65],
      [16.1, '', [349, 474, 0]],
      [18.5, 'B', [106, 89, 49], 0.72, 'drop'],
      [20.8, 'A', [342, 478, 54], 0.81],
      [23.2, 'B', [106, 89, 49], 0.72],
      [25.5, 'A', [342, 478, 54], 0.81],
    ],
    chapters: [
      [0, 'Feed'],
      [3.8, 'Return'],
      [6.1, 'Rally'],
      [13, 'Shot 5'],
      [16.1, 'Reset'],
      [17.3, 'B feeds'],
    ],
    lessons: [
      [
        0,
        'A feeds. Start at zero.',
        'Let the ball drop and bounce. A feeds gently across the diagonal to B. The feed does not count.',
      ],
      [
        3.8,
        'B returns • 1',
        'B plays after one bounce. That’s the first rally shot. A moves back into position.',
      ],
      [6.1, 'A returns • 2', 'A waits for one bounce and sends the ball back along the same diagonal.'],
      [
        8.4,
        'B returns • 3',
        'Repeat the same exchange. Keep the ball inside the singles sidelines and recover after each hit.',
      ],
      [10.7, 'A returns • 4', 'B is next. Aim for five shots together, then try for ten.'],
      [
        13,
        'B returns • 5',
        'Five is a target, not a stopping rule. Keep going if you can. Here A cannot reach the next ball.',
      ],
      [
        16.1,
        'Second bounce • reset',
        'That ends this rally. Start the count again at zero. B now feeds from the far baseline.',
      ],
      [
        17.3,
        'B starts the next rally',
        'B drop-feeds toward A. Change feeders every rally and keep the same diagonal for five rallies.',
      ],
      [
        20.8,
        'A returns • 1',
        'Now A takes the first return. B plays next. Continue the same pattern, one bounce per shot.',
      ],
      [
        23.2,
        'B returns • 2',
        'The pattern is repeating. Keep alternating shots, swap feeders after each rally and switch diagonals after five rallies.',
      ],
    ],
    positions(t) {
      const x = (keys) => lerp(t, keys);
      return {
        A: [
          x([
            [0, 292],
            [1.6, 292],
            [3.6, 253],
            [5, 256],
            [6.1, 292],
            [6.6, 292],
            [8.4, 253],
            [9.6, 256],
            [10.7, 292],
            [11.3, 292],
            [13.2, 246],
            [15.9, 245],
            [17.4, 262],
            [19.9, 257],
            [20.8, 292],
            [22.8, 255],
          ]),
          478,
          -1,
        ],
        B: [
          x([
            [0, 170],
            [2.5, 164],
            [3.8, 141],
            [4.2, 141],
            [5.8, 174],
            [7.3, 169],
            [8.4, 141],
            [8.8, 141],
            [10.3, 174],
            [12, 165],
            [13, 141],
            [13.4, 141],
            [15.4, 166],
            [17.4, 141],
            [18.9, 141],
            [20.6, 176],
            [22.2, 166],
            [23.2, 141],
          ]),
          89,
          1,
        ],
      };
    },
    phase: (t) => (t < 17.3 ? 'Rally 1' : 'Rally 2'),
    score: (t, i) =>
      t >= 23.2
        ? 'SHOT 2'
        : t >= 20.8
          ? 'SHOT 1'
          : t >= 17.3
            ? 'FEED'
            : t >= 16.1
              ? '5 SHOTS'
              : i
                ? 'SHOT ' + i
                : 'FEED',
  },
  'doubles-serve-return': {
    duration: 23.2,
    art: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    roles: { A: 'near', B: 'net', C: 'far', D: 'receiver' },
    shots: [
      [1.2, 'A', [278, 478, 102], 0.65, 'serve'],
      [3.95, 'C', [106, 89, 49], 0.72],
      [6.5, 'A', [308, 478, 54], 0],
      [8.45, 'D', [280, 219, 74], 0],
      [9.95, 'B', [171, 361, 67], 0.58],
      [12.55, '', [242, 120, 0]],
      [17.6, 'A', [170, 478, 102], 0.65, 'serve'],
      [20.25, 'D', [297, 89, 46], 0.72],
      [22.75, 'A', [195, 478, 54], 0.81],
      [25.2, 'D', [297, 89, 46]],
    ],
    chapters: [
      [0, 'Serve'],
      [3.95, 'Return'],
      [6.5, 'Open play'],
      [8.45, 'Volleys'],
      [12.55, 'Reset'],
      [16.4, 'Ad serve'],
    ],
    lessons: [
      [
        0,
        'A serves to C',
        'Point one starts from the deuce side. Aim into the striped box. B and D cover the net.',
      ],
      [
        3.95,
        'C returns after one bounce',
        'The point is now open. Here C chooses a crosscourt return to A. Other legal returns are fine.',
      ],
      [
        6.5,
        'A drives toward D',
        'A plays after one bounce. Watch for D at the net. The rest of this point is one example, not a set routine.',
      ],
      [8.45, 'D volleys across', 'D hits before the ball bounces. B steps in to meet the volley.'],
      [
        9.95,
        'B volleys into space',
        'B also hits before the bounce. In this example neither C nor D reaches the ball in time.',
      ],
      [
        12.55,
        'Second bounce • A + B win',
        'One point to A and B. A still serves. The next point starts from the ad side.',
      ],
      [
        13.6,
        'A changes sides. D receives.',
        'A moves left. D drops back to receive, C moves to the net and B covers the other side.',
      ],
      [
        16.4,
        'A serves to D',
        'Point two starts from the ad side. The serve goes diagonally into the other service box.',
      ],
      [
        20.25,
        'D returns after one bounce',
        'Play out the point again. Alternate serve sides, keeping A as the server for four points.',
      ],
      [
        22.75,
        'A returns • play on',
        'The pattern repeats. After point four, C serves a new round. Reset the score and rotate A → C → B → D.',
      ],
    ],
    positions(t) {
      const sw = ease((t - 13.6) / 2.5),
        x = (keys) => lerp(t, keys);
      return {
        A: [
          x([
            [0, 253],
            [1.6, 253],
            [3.8, 224],
            [5.4, 222],
            [6.5, 258],
            [7, 258],
            [9, 245],
            [13.6, 245],
            [16.1, 145],
            [18, 145],
            [19.9, 116],
            [21.7, 119],
            [22.75, 145],
          ]),
          478,
          -1,
        ],
        B: [
          x([
            [0, 105],
            [3.5, 119],
            [6.6, 108],
            [8.45, 104],
            [9.95, 119],
            [11.3, 107],
            [13.6, 107],
            [16.1, 318],
            [20, 309],
            [23, 319],
          ]),
          361,
          t < 14.9 ? -1 : 1,
        ],
        C: [
          x([
            [0, 170],
            [2.8, 162],
            [3.95, 141],
            [4.5, 141],
            [6.3, 169],
            [9, 156],
            [11.7, 184],
            [13.6, 184],
            [16.1, 120],
            [20.5, 128],
          ]),
          89 + 130 * sw,
          t < 14.9 ? 1 : -1,
        ],
        D: [
          x([
            [0, 310],
            [3.1, 299],
            [5.8, 332],
            [8.45, 310],
            [9.5, 327],
            [12, 307],
            [13.6, 307],
            [16.1, 336],
            [19.1, 348],
            [20.25, 332],
            [21, 332],
            [22.5, 324],
          ]),
          219 - 130 * sw,
          1,
        ],
      };
    },
    phase: (t) => (t < 13.6 ? 'Point 1' : 'Point 2'),
    score: (t) => (t >= 13.55 ? 'POINT 2  ·  AD' : t >= 12.55 ? 'A + B WIN' : 'POINT 1  ·  DEUCE'),
    footwork: (t) => t >= 13.65 && t < 15.9,
    serviceBox: (t) => (t >= 16.4 ? 224 : 113),
  },
};
