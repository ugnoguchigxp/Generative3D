/** Cloth over the shoulders: a cloak, a short cape and a shawl. */
import { Vector3 } from "three";
import { swatch } from "./extras-art";
import { type Bind, builder, lerp, mixed, smooth } from "./extras-mesh";
import { away, type Drape, draped, type Over } from "./over-body";
import type { Art, Piece } from "./piece";
import type { Choice } from "./wear-kind";
import { lightness } from "./wear-paint";

export const shoulders: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "cloak", label: "マント" },
	{ name: "cape", label: "短いケープ" },
	{ name: "shawl", label: "ショール" },
	{ name: "pinnedCloak", label: "右肩で留める外とう" },
	{ name: "imperialCloak", label: "金の蜜蜂と白い毛皮の大マント" },
];

const SIZE = 512;
/** A turned ermine collar above rows of gold bees on the velvet. */
function embroidery(on: Parameters<Art["draw"]>[0], gold: string) {
	on.fillStyle = "#f4ecdb";
	on.fillRect(0, 0, SIZE, 122);
	for (const x of [0, SIZE - 15]) on.fillRect(x, 0, 15, SIZE);
	on.fillStyle = "#463a32";
	for (let row = 0; row < 3; row++)
		for (let x = 12 + 22 * (row % 2); x < SIZE; x += 44) {
			const y = 18 + row * 38;
			on.beginPath();
			on.moveTo(x, y - 7);
			on.lineTo(x - 3, y + 6);
			on.lineTo(x + 3, y + 6);
			on.fill();
		}
	on.fillStyle = gold;
	on.fillRect(0, 120, SIZE, 4);
	for (let j = 0; j < 7; j++)
		for (let x = 36 + (j % 2) * 24; x < SIZE - 24; x += 49) {
			const y = 146 + j * 53;
			for (const side of [-1, 0, 1]) {
				on.beginPath();
				on.ellipse(
					x + side * 7,
					y - Math.abs(side) * 3,
					3,
					side ? 7 : 5,
					side * 1.12,
					0,
					Math.PI * 2,
				);
				on.fill();
			}
			on.fillRect(x - 2, y - 9, 4, 3);
		}
}
/** Folds that fall from the shoulders, a border and, on a shawl, a fringe. */
function capeArt(colour: string, trim: string, kind: string): Art {
	return {
		key: `cape ${kind} ${colour} ${trim}`,
		width: SIZE,
		height: SIZE,
		draw(on) {
			const dark = mixed(
				colour,
				"#1c1210",
				lightness(colour) > 0.5 ? 0.36 : 0.5,
			);
			on.fillStyle = colour;
			on.fillRect(0, 0, SIZE, SIZE);
			const shawl = kind === "shawl";
			on.fillStyle = trim;
			if (shawl) {
				for (const [from, deep] of [
					[0.8, 0.022],
					[0.838, 0.008],
				] as const)
					on.fillRect(0, from * SIZE, SIZE, deep * SIZE);
			} else {
				on.fillRect(0, 0.955 * SIZE, SIZE, 0.02 * SIZE);
				for (const x of [0.012, 0.976])
					on.fillRect(x * SIZE, 0, 0.012 * SIZE, SIZE);
			}
			if (kind === "imperialCloak") embroidery(on, trim);
			on.strokeStyle = dark;
			on.fillStyle = dark;
			on.lineCap = "round";
			// Each fold is a line that begins thin, swells and ends in a point.
			const folds = shawl ? 11 : 15;
			for (let k = 0; k < folds; k++) {
				const x = ((k + 0.5) / folds) * SIZE;
				const from = (0.16 + 0.1 * ((k * 7) % 4)) * SIZE;
				const to =
					(shawl ? 0.62 + 0.05 * (k % 3) : 0.8 + 0.05 * (k % 4)) * SIZE;
				const lean = ((k * 5) % 7) - 3;
				on.beginPath();
				on.moveTo(x, from);
				on.quadraticCurveTo(x + lean + 2.6, lerp(from, to, 0.6), x + lean, to);
				on.quadraticCurveTo(x + lean - 1.4, lerp(from, to, 0.6), x, from);
				on.fill();
			}
			on.lineWidth = 1.6;
			if (shawl)
				for (let x = 3; x < SIZE; x += 6) {
					on.beginPath();
					on.moveTo(x, 0.905 * SIZE);
					on.lineTo(x + (x % 4) - 1, SIZE);
					on.stroke();
				}
		},
	};
}

/** Which way a cloak is open that is pinned on the right shoulder, and how steeply up from the breast the pin is. */
const pinned = { turn: -58, rise: 42 };
/** The cut of each, on this person: heights go with their joints. */
function cuts(over: Over, kind: string): Drape {
	const { joint, middle } = over;
	const [hips, knee, foot] = ["hips", "left_knee", "left_foot"].map(
		(name) => joint(name).y,
	) as [number, number, number];
	const elbow = joint("left_elbow").y;
	if (kind === "shawl")
		return {
			edge: (down) => lerp(24, 15, smooth(0, 1.2, down)),
			// Its ends hang before, it covers the upper arms, and comes to a point behind.
			low: (round) => {
				const aside = Math.abs(180 - round);
				const front = smooth(118, 150, aside);
				const behind = smooth(70, 0, aside);
				return lerp(elbow + 0.05, hips + 0.09, Math.max(front, behind));
			},
			off: 0.012,
			flare: 0.05,
			folds: [0.006, 6],
			arms: 1,
			outside: true,
			columns: 46,
			rows: 9,
		};
	if (kind === "pinnedCloak")
		return {
			turn: pinned.turn,
			// Both edges meet at the pin, and part under it: the right arm is free, the left one is under the cloth.
			edge: (down) => lerp(3, 46, smooth(0.42, 1.7, down)),
			low: (round) =>
				Math.min(
					middle - 0.2,
					lerp(knee, hips, 0.04) -
						0.07 * Math.max(0, -Math.cos((round * Math.PI) / 180)),
				),
			off: 0.02,
			flare: 0.1,
			folds: [0.014, 8],
			arms: 1,
			outside: true,
			columns: 48,
			rows: 12,
		};
	const imperial = kind === "imperialCloak";
	const long = kind === "cloak" || imperial;
	const low = long ? lerp(foot, knee, imperial ? 0.03 : 0.45) : hips - 0.09;
	return {
		// Thrown back: from the clasp over the front of the shoulder, and down behind the arm.
		edge: (down) =>
			down < 1
				? lerp(imperial ? 9 : 20, 82, smooth(0, 1, down) * down ** 0.5)
				: lerp(82, 127, smooth(1, 1.75, down)) -
					(long ? (imperial ? 39 : 16) * smooth(2.2, 3.2, down) : 0),
		low: () => Math.min(low, middle - 0.2),
		off: 0.018,
		flare: imperial ? 0.32 : long ? 0.17 : 0.1,
		folds: long ? [0.016, 7] : [0.009, 6],
		arms: 1,
		outside: false,
		columns: 38,
		rows: long ? 12 : 9,
	};
}

/** Each corner held a little as those round it are: from the arm to the hip beside it there is no step in the cloth. */
function evened(rows: Bind[][]): Bind[][] {
	for (let pass = 0; pass < 4; pass++)
		rows = rows.map((row, i) =>
			row.map((_, k) => {
				const sum = new Map<number, number>();
				for (const [own, much] of [
					[row[k], 2],
					[row[k - 1], 1],
					[row[k + 1], 1],
					[rows[i - 1]?.[k], 1],
					[rows[i + 1]?.[k], 1],
				] as const) {
					const all = own?.reduce((n, [, w]) => n + w, 0);
					for (const [bone, w] of own ?? [])
						sum.set(bone, (sum.get(bone) ?? 0) + (w / all!) * much);
				}
				return [...sum];
			}),
		);
	return rows;
}

/** What lies over the shoulders of who is dressed so. */
export function cape(
	over: Over,
	kind: string,
	colour: string,
	trim: string,
	plate?: string,
): Piece[] {
	if (kind === "none" || !shoulders.some(({ name }) => name === kind))
		return [];
	const { bind, rig } = over;
	const mesh = builder();
	const how = cuts(over, kind);
	// Over the hand it goes with the forearm: each finger would draw it into a crease of its own.
	const forearm = rig.names.indexOf("left_elbow");
	const own = (held: Bind): Bind =>
		held.map(([bone, much]) => [
			/^left_(hand|forearm_(hand|wrist))/.test(rig.names[bone]!)
				? forearm
				: bone,
			much,
		]);
	const places = draped(over, how);
	// Below the hands the long train fans out on either side of the robe.
	if (kind === "imperialCloak") {
		const hip = over.joint("hips").y;
		const foot = over.joint("left_foot").y;
		for (const row of places)
			for (const p of row) p.x *= 1 + 0.56 * smooth(hip, foot, p.y);
	}
	const middle = new Vector3(0, over.middle, over.depth);
	// Its upper edge is rolled, so that it has a thickness round the neck.
	const rolled = places[0]!.map((p) => {
		const out = p.clone().sub(middle).setY(0).normalize();
		return [
			p
				.clone()
				.addScaledVector(out, -0.013)
				.add(new Vector3(0, 0.002, 0)),
			p
				.clone()
				.addScaledVector(out, -0.004)
				.add(new Vector3(0, 0.014, 0)),
		] as const;
	});
	const rows = [
		rolled.map(([inner]) => inner),
		rolled.map(([, top]) => top),
		...places,
	];
	const count = rows.length - 1;
	// Pinned on the right, it lies over the left arm and goes with that; the right one is free of it.
	const laid =
		kind === "pinnedCloak"
			? evened(
					rows.map((row) =>
						row.map((p) =>
							own(bind(p, lerp(0.15, 1, smooth(-0.06, 0.08, p.x)))),
						),
					),
				)
			: undefined;
	mesh.loft(rows, {
		uv: (i, k) => [k / how.columns, i / count],
		bind: (p, i, k) => {
			if (laid) return laid[i]![k]!;
			// Behind the arms it stays with the back when they reach forward, and is not drawn into it.
			const behind =
				(Math.atan2(Math.abs(p.x), p.z - over.depth) * 180) / Math.PI;
			return bind(p, lerp(how.arms, 0.2, smooth(112, 146, behind)));
		},
		line: 1,
	});
	const cloth = over.piece(mesh, "cape", capeArt(colour, trim, kind), true);
	if (
		(kind === "cloak" || kind === "cape") &&
		(plate === "tideCuirass" || plate === "warCuirass" || plate === "aegis")
	)
		return [cloth, pauldrons(over, places, plate)];
	return [cloth];
}

/** Overlapping shoulder plates following the same arm weights as the cloak underneath. */
function pauldrons(over: Over, places: Vector3[][], plate: string) {
	const mesh = builder();
	const sea = plate === "tideCuirass",
		war = plate === "warCuirass";
	const { art, at } = swatch(
		sea
			? ["#19837e", "#f3b345", "#ffea9c", "#124656"]
			: war
				? ["#a44929", "#dc8842", "#ffd78a", "#652519"]
				: ["#2a5b77", "#ce9233", "#ffe19d", "#142e45"],
	);
	const origin = new Vector3(0, over.middle, over.depth);
	const skin = (dye: number) => ({
		uv: () => at(dye),
		bind: (p: Vector3) => over.bind(p, 1),
		line: 0.72,
	});
	const n = 12;
	for (const s of [-1, 1])
		for (let j = 0; j < 3; j++) {
			const course = (row: number, lift: number) =>
				Array.from({ length: n + 1 }, (_, k) => {
					const edge = j * 2 + row;
					const path = places[edge]!;
					const p = path[s > 0 ? k : path.length - 1 - k]!;
					const dir = p.clone().sub(origin).normalize();
					const curl = sea ? 0.026 * Math.sin((Math.PI * k) / n) ** 2 : 0;
					const q = p
						.clone()
						.addScaledVector(dir, lift + 0.006 + (2 - j) * 0.002);
					q.y += curl * (1 - row / 4);
					return q;
				});
			const a = course(1, 0.005),
				b = course(2, 0.013),
				c = course(3, 0.013);
			const toward = new Vector3(s, 0.5, 0);
			mesh.loft([a, b, c], { ...skin(j === 1 ? 1 : 0), toward });
			mesh.loft([c, course(3, 0)], {
				...skin(3),
				toward: new Vector3(0, -1, 0),
			});
			mesh.tube(c, 0.005, 6, skin(1));
			mesh.tube([a[0]!, b[0]!, c[0]!], 0.005, 6, skin(2));
			if (sea)
				for (let k = 1; k < n; k += 2) {
					const p = b[k]!.clone().add(new Vector3(s * 0.006, 0.003, 0));
					mesh.tube([c[k]!, p, a[k]!], 0.003, 5, skin(2));
				}
			else
				for (let k = 1; k < n; k += 3)
					mesh.ball(
						b[k]!,
						[
							new Vector3(0.008, 0, 0),
							new Vector3(0, 0.008, 0),
							new Vector3(0, 0, 0.008),
						],
						4,
						6,
						skin(2),
					);
		}
	return over.piece(mesh, "pauldrons", art, true);
}
/** What holds a cloak together: a cord between two buttons under the throat, or a ring with a pin on the shoulder. */
export function clasp(over: Over, kind: string, metal: string): Piece[] {
	const ring = kind === "pinnedCloak";
	if (kind !== "cloak" && kind !== "imperialCloak" && kind !== "cape" && !ring)
		return [];
	const { bind, whole, middle } = over;
	const mesh = builder();
	const { art, at } = swatch([metal]);
	const rise = ring ? pinned.rise : 45;
	const on = (round: number, off: number) => {
		const r = whole.over(rise, round) + off;
		const a = (rise * Math.PI) / 180;
		return away(over, round, r * Math.cos(a), middle + r * Math.sin(a));
	};
	const skin = {
		uv: () => at(0),
		bind: (p: Vector3) => bind(p, 0.05),
		line: 0.6,
	};
	if (ring) {
		const p = on(pinned.turn, 0.027);
		const held = bind(p, 0.05);
		const still = { ...skin, bind: () => held };
		const out = p
			.clone()
			.sub(new Vector3(0, middle, over.depth))
			.normalize();
		const side = new Vector3(0, 1, 0).cross(out).normalize();
		const up = out.clone().cross(side).normalize();
		const spot = (a: number, b: number, off = 0) =>
			p
				.clone()
				.addScaledVector(side, a)
				.addScaledVector(up, b)
				.addScaledVector(out, off);
		// Open below, where its two ends are thicker.
		const turns = 16;
		mesh.tube(
			Array.from({ length: turns + 1 }, (_, i) => {
				const a = -Math.PI / 2 + 0.32 + (i / turns) * (Math.PI * 2 - 0.64);
				return spot(Math.cos(a) * 0.02, Math.sin(a) * 0.02);
			}),
			(i) => (i < 2 || i > turns - 2 ? 0.0056 : 0.0036),
			6,
			still,
		);
		mesh.tube(
			[spot(-0.004, 0.034, 0.005), spot(0.006, -0.044, 0.005)],
			0.0024,
			5,
			still,
		);
		return [over.piece(mesh, "clasp", art)];
	}
	const path = [-30, -20, -10, 0, 10, 20, 30].map((round) => on(round, 0.017));
	mesh.tube(path, 0.0032, 5, skin);
	for (const round of [-30, 30]) {
		const p = on(round, 0.024);
		const way = p
			.clone()
			.sub(new Vector3(0, middle, over.depth))
			.normalize();
		const side = new Vector3(0, 1, 0).cross(way).normalize();
		mesh.ball(
			p,
			[
				side.multiplyScalar(0.015),
				way.clone().cross(side).normalize().multiplyScalar(0.015),
				way.multiplyScalar(0.006),
			],
			6,
			10,
			skin,
		);
	}
	return [over.piece(mesh, "clasp", art)];
}
