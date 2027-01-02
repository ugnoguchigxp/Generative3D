/**
 * The World's Columbian Exposition in Chicago, 1893, as it was laid out: from the map that its Construction Department
 * issued in March 1893, and the sizes in feet that Rand McNally's handbook of that year gives.
 *
 * Metres. The middle of the basin's east end is 0: x goes north, -z goes west, to the Administration Building. (The court
 * lay 21.5 degrees off the points of the compass: here north, south, east and west are the court's own.)
 */
const feet = (n: number) => n * 0.3048;
export type Spot = readonly [x: number, z: number];
/** From x0 to x1 and from z0 to z1. */
export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
/** So wide from south to north, and so deep from west to east, about its middle. */
const about = (x: number, z: number, wide: number, deep: number): Rect => [
	x - feet(wide) / 2,
	z - feet(deep) / 2,
	x + feet(wide) / 2,
	z + feet(deep) / 2,
];

/** What all halls round the court had been agreed to have alike: a cornice sixty feet up. */
export const CORNICE = feet(60);
/** How high the water of the basin stands, the ground being 0. */
export const LEVEL = -2.2;

export const halls = {
	manufactures: about(103 + feet(1687) / 2, -190, 1687, 787),
	agriculture: about(-101 - feet(500) / 2, -184.5, 500, 800),
	machinery: about(-107 - feet(492) / 2, -408 - feet(846) / 2, 492, 846),
	machineryAnnex: about(-107 - feet(490) / 2, -666 - feet(550) / 2, 490, 550),
	electricity: about(95 + feet(690) / 2, -464.5, 690, 345),
	mines: about(98 + feet(700) / 2, -611.5, 700, 350),
	station: about(0, -703.5, 450, 226),
	musicHall: about(108, 26, 140, 200),
	casino: about(-103, 26, 140, 200),
} as const satisfies Record<string, Rect>;
export const administration = {
	at: [0, -538] as Spot,
	/** Over all of it, and each of its four pavilions; to the top of the outer dome. */
	wide: feet(262),
	pavilion: feet(84),
	high: feet(275),
} as const;
/** Forty-eight columns, for the states and territories, twenty-four on either side of the water gate. */
export const peristyle = {
	z: 53,
	deep: 15,
	arch: 13,
	ends: 84,
	columns: 48,
} as const;

/** The basin: two straight sides, its round east end about [0, -ROUND], and an arm to each canal at the west. */
export const ROUND = 44.6;
export const WEST = -418;
const ARM = [-383, -336] as const;
/** The water gate from the lake goes in under the terrace here, so wide to either side. */
const GATE = 3;
export const DECK = 28;
export const canals = { from: ARM[0], to: ARM[1], north: 330, south: -248 };
const quarter = (from: number) =>
	Array.from({ length: 16 }, (_, i): Spot => {
		const a = from + (i / 15) * (Math.PI / 2);
		return [ROUND * Math.sin(a), -ROUND + ROUND * Math.cos(a)];
	});
/** Round the basin, from its south side over the east end and the north. */
export const basin: readonly Spot[] = [
	...quarter(-Math.PI / 2),
	...quarter(0).slice(1),
	[ROUND, -316],
	[52, -330],
	[66, ARM[1]],
	[canals.north, ARM[1]],
	[canals.north, ARM[0]],
	[80, ARM[0]],
	[80, -408],
	[70, WEST],
	[-70, WEST],
	[-80, -408],
	[-80, ARM[0]],
	[canals.south, ARM[0]],
	[canals.south, ARM[1]],
	[-66, ARM[1]],
	[-52, -330],
	[-ROUND, -316],
];
/** Whether that is in the basin or the water gate. */
export const inBasin = (x: number, z: number) =>
	(Math.abs(x) < GATE && z < 95 && z > DECK) ||
	(z > -ROUND
		? Math.hypot(x, z + ROUND) < ROUND
		: z > WEST && Math.abs(x) < (z < ARM[1] ? 80 : ROUND));

/** The map as it is printed lies otherwise: a place on it, a print 1300 wide, on the court's own lines. */
export function onMap(X: number, Y: number): Spot {
	const [c, s] = [Math.cos(0.3752), Math.sin(0.3752)];
	const [dx, dy] = [X - 600, Y - 915];
	return [-5 - 2.386 * (dx * s + dy * c), -241 + 2.386 * (dx * c - dy * s)];
}
const drawn = (points: readonly Spot[]) => points.map((p) => onMap(...p));
/** The shore of Lake Michigan, from the north down, with the pier for the battleship and that of the moving walk. */
export const shore: readonly Spot[] = [
	...drawn([
		[330, -400],
		[440, 60],
		[485, 283],
		[502, 350],
		[545, 412],
		[600, 466],
		[640, 508],
		[718, 508],
		[718, 515],
		[590, 526],
		[594, 610],
		[612, 672],
	]),
	[150, -6],
	[146, 92],
	[71, 92],
	[71, 70],
	[GATE, 70],
	[GATE, DECK],
	[-GATE, DECK],
	[-GATE, 70],
	[-62, 70],
	[-62, 95],
	[-76, 130],
	[-76, 484],
	[-126, 484],
	[-126, 130],
	[-139, 95],
	[-139, -40],
	...drawn([
		[742, 960],
		[790, 990],
		[942, 1196],
		[1010, 1420],
		[1100, 2000],
	]),
];
/** The lagoon and what else of water lies among the halls; and the wooded island in it. */
export const lagoon = drawn([
	[343, 548],
	[372, 541],
	[402, 545],
	[420, 572],
	[452, 590],
	[461, 643],
	[476, 703],
	[490, 751],
	[505, 799],
	[446, 822],
	[384, 848],
	[366, 812],
	[352, 790],
	[362, 742],
	[371, 700],
	[368, 640],
	[352, 590],
]);
export const northPond = drawn([
	[352, 440],
	[400, 446],
	[468, 440],
	[476, 458],
	[430, 468],
	[404, 508],
	[392, 480],
	[348, 472],
]);
export const southPond = drawn([
	[712, 985],
	[740, 990],
	[762, 1040],
	[752, 1080],
	[722, 1096],
	[700, 1060],
	[690, 1036],
]);
export const island = drawn([
	[388, 580],
	[404, 566],
	[420, 590],
	[432, 640],
	[440, 690],
	[458, 740],
	[452, 780],
	[424, 800],
	[396, 780],
	[386, 740],
	[398, 700],
	[388, 640],
]);
/** What else stood on the grounds, each as it is seen from afar: size in feet along the court's lines or the map's, height in metres. */
export type Farther = {
	name: string;
	at: Spot;
	size: readonly [wide: number, deep: number];
	/** On the map's own lines, not on the court's. */
	map?: true;
	high: number;
	dome?: readonly [round: number, top: number];
	tint: string;
	roof?: string;
};
export const farther: readonly Farther[] = [
	{
		name: "United States Government",
		at: onMap(501, 614),
		size: [415, 345],
		high: 18,
		dome: [18, 84],
		tint: "#c9c2b2",
		roof: "#6e7370",
	},
	{
		name: "Transportation",
		at: onMap(338, 850),
		size: [960, 420],
		high: 17,
		dome: [9, 50],
		tint: "#b98f74",
		roof: "#8f7365",
	},
	{
		name: "Horticulture",
		at: onMap(333, 687),
		size: [998, 250],
		map: true,
		high: 15,
		dome: [28, 40],
		tint: "#d6d2c4",
		roof: "#8fa3a0",
	},
	{
		name: "Woman's",
		at: onMap(316, 567),
		size: [388, 199],
		map: true,
		high: 18,
		tint: "#d9d4c7",
	},
	{
		name: "Illinois",
		at: onMap(359, 497),
		size: [160, 450],
		map: true,
		high: 15,
		dome: [11, 70],
		tint: "#d3cdbf",
	},
	{
		name: "Fine Arts",
		at: onMap(405, 411),
		size: [320, 500],
		map: true,
		high: 17,
		dome: [14, 38],
		tint: "#dcd8cc",
	},
	{
		name: "Fisheries",
		at: onMap(470, 541),
		size: [165, 365],
		high: 13,
		dome: [9, 26],
		tint: "#c9a68a",
		roof: "#a5785f",
	},
	{
		name: "Forestry",
		at: onMap(842, 1092),
		size: [528, 208],
		high: 14,
		tint: "#a08a72",
		roof: "#7f7264",
	},
	{
		name: "Stock Pavilion",
		at: onMap(604, 1069),
		size: [280, 440],
		high: 14,
		tint: "#d3cdbf",
	},
];
/** The first great wheel, 264 feet high, a kilometre off on the Midway Plaisance. */
export const wheel = { at: onMap(-130, 581), high: feet(264) } as const;
