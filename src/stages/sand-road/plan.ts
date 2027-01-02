/** A road through the sand of a dry land, with nothing on it: the dunes lie round it on all sides. */
import type { StagePlan } from "../../play";
import { lane } from "../lane";
import { longWay } from "../long-way";

/** Metres from the road's middle to the lane past those who stand by it, towards whoever watches. */
const LANE = 0.35;
/** Where something may stand a little off the road, behind those who talk half way along it, and those on either side of it. */
const [OFF, APART] = [{ x: 1.55, z: -3.2 }, 1.05] as const;
/** From one who goes along the road to another who goes with them. */
const PAIR = 0.95;
/** What the road is called in all that is told of it. */
const SAND = "the road through the sand";
const road = longWay({
	version: 1,
	means:
		"A road through the sand of a dry land, with stones along it, no house, no tree and no water, and dunes on all sides: twenty-four metres to walk",
	called: "road",
	way: SAND,
	side: 1,
	row: 0.5,
	lane: -LANE,
	out: 2.6,
	over: 7,
});
const off = (x: number, means: string): StagePlan["marks"][string] => ({
	means,
	at: [x, OFF.z],
	spot: [x, OFF.z + 0.6],
	open: true,
});
type Shot = StagePlan["shots"][string];
const along = road.marks;
/** Within reach of a place by the road that has none beside it yet: two can stop at each of them. */
const beside = (name: string): StagePlan["marks"][string] => {
	const { at, spot } = along[name]!;
	return {
		means: `There too, within reach of whoever is at \`${name}\``,
		at: [at[0] + PAIR, at[1]],
		spot: [spot[0] + PAIR, spot[1]],
		open: true,
	};
};
/** Behind a place by the road, as it is seen from the road: two who go on from there side by side are both seen from behind till the last. */
const abreast = (name: string): StagePlan["marks"][string] => {
	const [x, z] = along[name]!.at;
	return {
		means: `There too, a pace behind whoever is at \`${name}\`, abreast of them for whoever looks along the road: two who set out from such a pair of places and go to the next, each by a walk of their own in one beat, are both seen from behind till the last`,
		at: [x, z - PAIR],
		spot: [x + 0.55, z - PAIR],
		open: true,
	};
};
const marks: StagePlan["marks"] = {
	...along,
	"road-quarter-beside": beside("road-quarter"),
	"road-further-beside": beside("road-further"),
	// (Those who are seen from behind as they go must not go, nor end, one behind the other.)
	"road-further-abreast": abreast("road-further"),
	"road-end-abreast": abreast("road-end"),
	"off-the-road": off(
		OFF.x,
		"Three metres behind the road, between those at `road-middle-beside` and `road-middle-across`: for what stands there by itself, as a hut or a tent; nobody stands there",
	),
	"off-the-road-left": off(
		OFF.x - APART,
		"On the left of what is at `off-the-road`, within reach of it",
	),
	"off-the-road-beside": off(
		OFF.x + APART,
		"On the right of what is at `off-the-road`, within reach of it",
	),
};
/** Where one leaves the road for what is off it: half way between the two that it is seen between. */
const LEAVES = 1.55;
/** How it goes from there: past the one half of the road, and along before what stands off it. (So that two who meet there go round each other, and neither waits.) */
const [PAST, BEFORE] = [-1.98, -2.2] as const;
const between = (from: number, to: number) =>
	Object.entries(marks).filter(([, { at }]) => at[1] > from && at[1] <= to);
/** Those by the road, by a lane before them all; and those a pace behind these. */
const [byTheRoad, behind] = [
	Object.fromEntries(between(-0.5 - PAIR, 0)),
	between(OFF.z, -0.5 - PAIR),
];
/** Where one goes between two of the row, for a place behind it: next to that place, on its left or on its right. */
const GAPS = [-0.95, 1.93, -2.03];
/** Along the back of those behind the row, and past before what stands off the road. */
const BACK = -2.28;
/** To those behind the others by a gap in the row: straight on one would walk through whoever they are abreast of. */
const back: StagePlan["ways"] = behind.flatMap(
	(
		[
			to,
			{
				at: [x, z],
			},
		],
		i,
	) => {
		/** The gap that one comes through from there. */
		const gapFrom = (from: number) =>
			x === along["road-end"]!.at[0]
				? x + GAPS[2]!
				: x + (from < x ? GAPS[0]! : GAPS[1]!);
		return [
			...Object.entries(byTheRoad).map(([from, { at }]) => {
				const gap = gapFrom(at[0]);
				const near = Math.abs(at[0] - x) < Math.abs(gap - x);
				return {
					between: [from, to] as const,
					by: near
						? at[0] === x
							? []
							: ([[at[0], z]] as const)
						: ([
								[at[0] + Math.sign(gap - at[0]) * 0.5, LANE],
								[gap, LANE],
								[gap, z],
							] as const),
				};
			}),
			...behind.slice(i + 1).map(([other]) => ({
				between: [to, other] as const,
				by: [],
			})),
			...Object.entries(marks)
				.filter(([it, { at }]) => at[1] === OFF.z && it !== "off-the-road")
				.map(([other, { at }]) => ({
					between: [to, other] as const,
					by: [
						[x - 0.9, BACK],
						[at[0], BACK],
					] as const,
				})),
		];
	},
);
/** From each place by the road to those off it, and from one of these to the next: before what stands there, not through it. */
const aside: StagePlan["ways"] = Object.entries(marks)
	.filter(([it, { at }]) => at[1] === OFF.z && it !== "off-the-road")
	.flatMap(
		(
			[
				to,
				{
					at: [x],
				},
			],
			i,
			all,
		) => [
			...Object.entries(byTheRoad).map(([from, { at }]) => ({
				between: [from, to] as const,
				by: [
					[at[0] + Math.sign(LEAVES - at[0]) * 0.53, LANE],
					[LEAVES, LANE],
					[LEAVES, PAST],
					[x, BEFORE],
				] as const,
			})),
			...all.slice(i + 1).map(([other, { at }]) => ({
				between: [to, other] as const,
				by: [
					[x, BEFORE],
					[at[0], BEFORE],
				] as const,
			})),
		],
	);
/** So narrow is a picture near those who may have somebody behind them: the face of that one too can be read. */
const NARROW = 0.91;
/** The lens that is near those half way along, near those elsewhere. */
const near = (name: string): Pick<Shot, "eye" | "to"> => {
	const { eye, to } = road.shots.medium!;
	const x = along[name]!.at[0] - along["road-middle"]!.at[0];
	return { eye: [eye[0] + x, eye[1], eye[2]], to: [to[0] + x, to[1], to[2]] };
};
const alongTheRoad = lane(byTheRoad, LANE);
const sand: StagePlan = {
	...road,
	marks,
	// (On the sand, between two who look at it.)
	places: {
		"between-the-near": {
			means:
				"On the ground between those at `road-middle` and `road-middle-beside`",
			by: ["road-middle", "road-middle-beside"],
			at: [-0.02, -0.12],
		},
		"between-the-two": {
			means:
				"On the ground between those at `road-middle-beside` and `road-middle-across`, who are two metres apart; whoever goes to what is off the road goes this way, so that nothing is to lie here then",
			by: ["road-middle-beside", "road-middle-across"],
			at: [LEAVES, -0.3],
		},
	},
	ways: [...alongTheRoad, ...back, ...aside],
	reach: [
		...road.reach!,
		["road-quarter", "road-quarter-beside"],
		["road-further", "road-further-beside"],
	],
	// (There is nothing that a lens could run into: it may be on either side.)
	roam: {
		walls: [
			[-19, 7],
			[19, 7],
			[19, -6.5],
			[-19, -6.5],
		],
		stands: [],
		open: true,
	},
	shots: {
		...road.shots,
		"at-the-road-quarter": {
			...road.shots.medium!,
			means: "Close to those six metres on from where the road begins",
			...near("road-quarter"),
		},
		"at-the-road-further": {
			...road.shots.medium!,
			means: "Close to those six metres before the road ends",
			...near("road-further"),
			fov: road.shots.medium!.fov * NARROW,
		},
		"at-the-road-end": {
			...road.shots["at-the-road-end"]!,
			fov: road.shots["at-the-road-end"]!.fov * NARROW,
		},
		"after-them": {
			means:
				"From beside those half way along, after whoever goes on towards the end of the road: whoever stays behind is near, on the left",
			eye: [-0.5, 1.55, 1],
			to: [9, 1.1, -0.9],
			fov: 33,
		},
		"off-the-road": {
			means: "Close to what stands off the road, and to whoever is there",
			eye: [0.4, 1.5, 0.8],
			to: [OFF.x, 0.82, OFF.z],
			fov: 33,
		},
	},
};

const straightWays: StagePlan["ways"] = [
	...alongTheRoad.map(({ between }) => ({ between })),
	...back,
	...aside,
];
const walk = {
	means:
		"Walk along the row of marks when the road is clear, or use the lane to pass others",
	usual: "lane",
	of: ["lane", "straight"],
};

export const sandRoad: StagePlan = {
	...sand,
	values: {
		walk: {
			...walk,
			means: `${walk.means}. With 'straight-to-verge', one may also go directly to the stone's place at the side when the sand is empty`,
			of: [...walk.of, "straight-to-verge"],
		},
	},
	as(asked) {
		if (asked.walk === "straight-to-verge") {
			return {
				...sand,
				ways: straightWays.map((way) => {
					const [from, to] = way.between;
					return from === "road-middle-across" && to === "off-the-road-beside"
						? { between: way.between }
						: way;
				}),
			};
		}
		return asked.walk === "straight" ? { ...sand, ways: straightWays } : sand;
	},
};

/** Told of the plain, not of the sand. */
const over = <T extends { means: string }, All extends Record<string, T>>(
	all: All,
) =>
	Object.fromEntries(
		Object.entries(all).map(([name, it]) => [
			name,
			{ ...it, means: it.means.replaceAll(SAND, "the road across the plain") },
		]),
	) as All;
/** The same road where the land is green: whoever would look lost among the dunes. */
const plain: StagePlan = {
	...sand,
	means:
		"A road of earth across a wide plain of grass, with stones along it, no house, no tree and no water near, and low hills with woods all round: twenty-four metres to walk",
	marks: over(sand.marks),
	places: over(sand.places!),
	shots: over(sand.shots),
};

export const plainRoad: StagePlan = {
	...plain,
	values: { walk },
	as: (asked) =>
		asked.walk === "straight" ? { ...plain, ways: straightWays } : plain,
};
