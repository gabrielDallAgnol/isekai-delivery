/** Where nothing grows in the temple quarter (clearings.ts), x, z and how far; and what does grow in it behind its walls. */
export type Clearing = readonly [x: number, z: number, radius: number];

/** The bend of the cherry climb from which the pagoda and the white mountain are seen one over the other: a gap in the rail, and no tree down the hill before it. */
export const CHERRY_VIEW: Clearing[] = [[553.5, -1474.5, 7]];
const DOWN_THE_HILL: Clearing[] = [[543, -1476, 11], [527, -1478, 14], [508, -1480, 14]];

export const TEMPLE_CLEARINGS: Clearing[] = [...CHERRY_VIEW, ...DOWN_THE_HILL];

/**
 * The trees in the temples' yards, four metres behind their walls, so that their crowns stand over the ochre and the green
 * tiles: x, z and size. They are what changes here with the year: blossom, green, red and snow. Each was put where no hall and no house
 * stands, and none is before the pagoda. (The woods plant them, woodsPlan.ts: nothing else grows between houses.)
 */
export const YARD_TREES: Record<'cherry' | 'maple' | 'pine', Array<[x: number, z: number, size: number]>> = {
  cherry: [[153.5, -1515.0, 0.9], [11.0, -1541.2, 1.0], [22.6, -1518.0, 0.98], [159.5, -1488.5, 0.88], [-205.2, -1493.4, 0.92], [-317.9, -1415.5, 0.89], [-98.8, -1531.0, 1.09], [-165.3, -1511.1, 1.02], [188.6, -1475.5, 0.91], [425.9, -1396.5, 1.03], [-127.2, -1499.1, 1.02], [-104.5, -1505.3, 1.08], [180.3, -1510.7, 1.0], [-10.3, -1552.3, 1.05], [-175.7, -1450.4, 1.06], [194.1, -1541.6, 1.05], [-152.2, -1447.9, 0.99], [373.9, -1481.3, 0.89], [-9.9, -1472.5, 1.08], [164.1, -1422.5, 0.92], [-204.0, -1563.3, 1.11], [409.8, -1489.9, 0.98], [-137.6, -1415.2, 0.97], [10.0, -1436.8, 1.12], [131.2, -1400.2, 0.92], [-455.2, -1396.0, 1.0], [80.8, -1413.4, 0.98], [-35.2, -1421.0, 1.02], [227.9, -1617.7, 0.97], [-462.8, -1438.3, 1.04], [-452.7, -1473.9, 0.87], [260.7, -1640.0, 0.9], [-489.5, -1469.8, 0.87], [-458.4, -1506.4, 0.9], [-524.6, -1470.3, 0.96], [-466.1, -1540.3, 1.11], [-466.1, -1578.0, 0.95], [-545.1, -1506.2, 0.89]],
  maple: [[74.8, -1535.2, 0.87], [49.2, -1538.7, 0.96], [66.5, -1513.6, 1.1], [-293.2, -1437.1, 1.13], [-334.8, -1398.6, 0.97], [-73.0, -1535.9, 0.96], [-187.8, -1476.1, 0.87], [-293.6, -1405.9, 0.98], [-311.2, -1389.0, 0.94], [429.5, -1420.1, 1.11], [-352.8, -1411.3, 1.03], [159.2, -1463.1, 0.99], [-207.9, -1522.8, 1.05], [-376.3, -1405.2, 1.15], [-387.3, -1442.4, 1.12], [42.6, -1420.4, 0.93], [-415.7, -1468.0, 1.04], [-89.5, -1384.7, 0.87], [-509.9, -1525.1, 0.89]],
  pine: [[-207.1, -1466.4, 0.86], [-122.2, -1525.2, 0.94], [-273.7, -1422.5, 1.06], [-167.7, -1484.6, 0.94], [-73.8, -1511.7, 0.89], [-184.8, -1520.2, 1.02], [10.0, -1499.7, 0.94], [298.1, -1403.1, 1.13], [-10.3, -1577.0, 0.94], [-10.3, -1610.8, 1.11], [-233.1, -1579.5, 0.9], [439.2, -1520.2, 1.06], [10.2, -1397.4, 1.08], [104.3, -1379.8, 1.09], [-466.1, -1616.2, 1.15]],
};
