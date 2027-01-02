/**
 * The plan of a hall: the floor, the decks of seats and what is pulled out over the floor, the walls and the roof. Nothing
 * is drawn here. The floor's middle is over the origin and its length goes along z; the main side is +x, a stage is at -z.
 */
import { type P, type Ring, ringOf, shrunk } from "../stadium/ring";
import {
	aislesOf,
	type Deck,
	docksOf,
	raised,
	type Region,
	type RegionName,
	type Site,
} from "../stadium/stands";
import { type Roof, roofOf } from "./roof";
import type { Free } from "./rules";
import type { GymAsked } from "./values";

type Tell = (what: string, there: number | string, why: string) => void;
/** Rows that are pulled out of a wall, or stand folded up against it. */
export type Banks = {
	ring: Ring;
	regions: Region[];
	/** How far out they come, and how deep they are when they are in. */
	deep: number;
	folded: number;
	out: boolean;
	high: number;
};
export type Stage = {
	/** Its front edge, and how far its opening goes up. */
	z: number;
	top: number;
	wide: number;
	deep: number;
	high: number;
};
export type Hall = {
	/** The edge of the floor, and the same with its corners as they are drawn on paper. */
	ring: Ring;
	shape: P[];
	regions: Region[];
	banks?: Banks;
	/** What one sees as the walls from inside, over the seats; and the outer face of the building. */
	skin: P[];
	outer: P[];
	stage?: Stage;
	roof: Roof;
	/** What may be played on. */
	free: Free;
	/** How high the floor is that goes round behind the first row, if the seats are one floor up. */
	up: number;
};
/** When they are in, they stand so deep before the wall. */
const FOLDED = 1.1;
/** Where the seats are one floor up, one can walk round where there are none. */
const WALK = 2.4;
/** A way in for players, and for all that is carried. */
export const WAY = { wide: 3, high: 2.7 };

const box = (x0: number, z0: number, x1: number, z1: number): P[] => [
	[x0, z1],
	[x1, z1],
	[x1, z0],
	[x0, z0],
];
/** The floor as it is drawn on paper: a rectangle, or one with its corners cut off. */
function shapeOf({ long, wide, plan, corner }: GymAsked): P[] {
	const [w, l] = [wide / 2, long / 2];
	if (plan !== "octagon") return box(-w, -l, w, l);
	const c = Math.min(corner, w * 0.72, l * 0.72);
	return [
		[-w + c, l],
		[w - c, l],
		[w, l - c],
		[w, -l + c],
		[w - c, -l],
		[-w + c, -l],
		[-w, -l + c],
		[-w, l - c],
	];
}
/** Which sides have fixed seats, and from where to where. */
function sitesOf(asked: GymAsked, ring: Ring, tell: Tell): Site[] {
	const { sides, tiers, rows, upper, ends, lift: base } = asked;
	if (sides === "none") return [];
	const all = ring.long;
	const many = (less: number) => ({
		tiers,
		rows: Math.max(0, rows - less),
		upper: Math.max(1, upper - less),
	});
	const site = (
		name: RegionName,
		from: number,
		to: number,
		ask = many(name === "near" || name === "far" ? ends : 0),
	): Site => ({ name, from, to, ask, base, standing: false });
	if (sides === "one" || sides === "long") {
		const straight =
			asked.long - 2 * (asked.plan === "box" ? 0.05 : asked.corner);
		const half = Math.max(3.2, straight / 2);
		return ([1, -1] as const).slice(0, sides === "one" ? 1 : 2).map((s) => {
			const u = ring.near([s * 1e4, 0]);
			return site(s > 0 ? "main" : "side", u - half, u + half);
		});
	}
	const c = (
		[
			[1, 1],
			[1, -1],
			[-1, -1],
			[-1, 1],
		] as const
	).map(([x, z]) => ring.near([x * 1e4, z * 1e4]));
	const far = many(ends);
	let open = sides === "horseshoe";
	if (asked.stage === "end" && !open) {
		open = true;
		tell("sides", "horseshoe", "the stage is at that end");
	}
	return [
		site("near", c[3]! - all, c[0]!),
		site("main", c[0]!, c[1]!),
		// (Of a horseshoe the lowest deck still goes all round, if there are others over it.)
		site(
			"far",
			c[1]!,
			c[2]!,
			open
				? { ...far, tiers: tiers > 1 && asked.stage === "none" ? 1 : 0 }
				: far,
		),
		site("side", c[2]!, c[3]!),
	];
}
/** The benches that are pulled out, on a line of their own further in. */
function banksOf(asked: GymAsked, tell: Tell): Banks | undefined {
	if (!asked.pull) return;
	const { wide, long, tread, pullAt, pullRise } = asked;
	const corner = asked.plan === "box" ? 0.5 : asked.corner;
	const round = pullAt === "round" && asked.stage === "none";
	const both = pullAt !== "one";
	let many = asked.pull;
	const deepOf = (n: number) => n * tread + 0.35;
	const room = () => [
		wide - deepOf(many) * (both ? 2 : 1),
		long - (round ? 2 * deepOf(many) : 0),
	];
	// (Some of the floor has to be left.)
	while (many > 1 && (room()[0]! < 11 || room()[1]! < 16)) many--;
	if (many < asked.pull)
		tell("pull", many, "more rows would leave no floor to play on");
	const deep = deepOf(many);
	const [x0, x1] = [both ? deep - wide / 2 : -wide / 2, wide / 2 - deep];
	const z = long / 2 - (round ? deep : 0);
	const ring = ringOf(box(x0, -z, x1, z), 0.25);
	const along = Math.min(long / 2 - corner, z) - 0.7;
	const across = Math.min(wide / 2 - corner, x1) - 0.7;
	const rows = Array.from({ length: many }, (_, k) => ({
		d: k * tread,
		deep: k === many - 1 ? tread + 0.35 : tread,
		y: 0.22 + k * pullRise,
	}));
	const made = (name: RegionName, way: P, half: number): Region[] => {
		const u = ring.near([way[0] * 1e4, way[1] * 1e4]);
		const middle = u > ring.long - 1e-6 ? u - ring.long : u;
		if (half < 2.5) return [];
		const [from, to] = [middle - half, middle + half];
		const deck: Deck = {
			region: name,
			level: 0,
			from,
			to,
			rows,
			back: deep,
			aisles: aislesOf(ring, from, to, deep - 0.4, asked.seat),
			holes: [],
			doors: [],
			standing: false,
			goesOn: [false, false],
			least: 0,
		};
		return [
			{
				name,
				from,
				to,
				decks: [deck],
				back: deep,
				outer: deep,
				high: rows.at(-1)!.y,
			},
		];
	};
	return {
		ring,
		deep,
		folded: FOLDED,
		out: asked.pulled === "out",
		high: rows.at(-1)!.y + 0.5,
		regions: [
			...made("main", [1, 0], along),
			...(both ? made("side", [-1, 0], along) : []),
			...(round
				? [...made("near", [0, 1], across), ...made("far", [0, -1], across)]
				: []),
		],
	};
}

export function hallOf(asked: GymAsked, tell: Tell): Hall {
	const shape = shapeOf(asked);
	const { wide, long } = asked;
	// (Where stands go round a square corner it is a little round, so that there is a way round it.)
	const square = ["none", "one", "long"].includes(asked.sides) ? 0.05 : 0.5;
	const ring = ringOf(shape, asked.plan === "rounded" ? asked.corner : square);
	// Everybody is to see the nearest line of a basketball floor in the middle.
	const focus = Math.max(2, Math.min(wide / 2 - 7.5, long / 2 - 14));
	const regions = raised(
		{ ...asked, midRows: asked.upper, taper: 0 },
		ring,
		sitesOf(asked, ring, tell),
		() => focus,
		3,
	);
	const up = regions.length && asked.lift > 2 ? asked.lift : 0;
	// Players come in through the stands at their corners, where these go all round.
	if (regions.length > 2)
		docksOf(
			asked.seat,
			ring,
			regions,
			(
				[
					[1, 1],
					[1, -1],
					[-1, -1],
					[-1, 1],
				] as const
			).map(([x, z]) => ring.near([x * 1e4, z * 1e4])),
			WAY,
		);
	const back = (name: RegionName) =>
		regions.find((it) => it.name === name)?.back ?? (up ? WALK : 0);
	const most = Math.max(up ? WALK : 0, ...regions.map((it) => it.back)) + 0.2;
	const skin =
		asked.plan === "box"
			? box(
					-wide / 2 - back("side") - (back("side") ? 0.2 : 0),
					-long / 2 - back("far") - (back("far") ? 0.2 : 0),
					wide / 2 + back("main") + (back("main") ? 0.2 : 0),
					long / 2 + back("near") + (back("near") ? 0.2 : 0),
				)
			: most > 0.3
				? asked.plan === "octagon"
					? shrunk(shape, -most)
					: ring.line(most, 0.17)
				: asked.plan === "octagon"
					? shape
					: ring.line(0, 0.17);
	let staged = asked.stage === "end";
	if (staged && asked.plan !== "box") {
		staged = false;
		tell("stage", "none", "a stage needs a straight wall at its end");
	}
	const thick =
		asked.kind === "arena" || asked.kind === "octagon"
			? 7
			: asked.kind === "town"
				? 4.5
				: 0.35;
	let outer = shrunk(skin, -thick);
	if (staged)
		outer = box(
			Math.min(...outer.map((p) => p[0])),
			Math.min(...skin.map((p) => p[1])) - asked.stageDeep - 0.4,
			Math.max(...outer.map((p) => p[0])),
			Math.max(...outer.map((p) => p[1])),
		);
	const clears = [
		...regions.flatMap(({ decks }) =>
			decks.flatMap((deck) => {
				const last = deck.rows.at(-1)!;
				return [deck.from, (deck.from + deck.to) / 2, deck.to].map((u) => ({
					at: ring.at(u, last.d + last.deep).at,
					high: last.y + 2.5,
				}));
			}),
		),
		...(asked.gallery
			? [{ at: [wide / 2, 0] as P, high: asked.galleryHigh + 2.1 }]
			: []),
		...(up ? skin.map((at) => ({ at, high: up + 2.5 })) : []),
		// (Over a stage, room for its curtains, at its mouth and at its back.)
		...(staged
			? [0, asked.stageDeep].map((deep) => ({
					at: [0, -long / 2 - deep] as P,
					high: asked.stageHigh + 3.7,
				}))
			: []),
	];
	const roof = roofOf(asked, outer, clears);
	if (roof.raised > 0.05)
		tell(
			"clear",
			Math.round((asked.clear + roof.raised) * 10) / 10,
			"the last rows or the stage would stand in the roof",
		);
	const stageWide = Math.min(asked.stageWide, wide - 3);
	if (staged && stageWide < asked.stageWide)
		tell("stageWide", stageWide, "the hall is no wider");
	const stage: Stage | undefined = staged
		? {
				z: Math.min(...skin.map((p) => p[1])),
				high: asked.stageHigh,
				wide: stageWide,
				deep: asked.stageDeep,
				top: Math.min(asked.stageHigh + 4.6, roof.under([0, -long / 2]) - 0.7),
			}
		: undefined;
	const banks = banksOf(asked, tell);
	const inset = (name: RegionName) =>
		banks?.regions.some((it) => it.name === name)
			? banks.out
				? banks.deep
				: banks.folded
			: 0;
	return {
		ring,
		shape,
		regions,
		...(banks && { banks }),
		skin,
		outer,
		...(stage && { stage }),
		roof,
		free: {
			x0: -wide / 2 + inset("side"),
			x1: wide / 2 - inset("main"),
			z0: -long / 2 + inset("far"),
			z1: long / 2 - inset("near"),
			shape: asked.plan === "rounded" ? ring.line(0, 0.17) : shape,
		},
		up,
	};
}
