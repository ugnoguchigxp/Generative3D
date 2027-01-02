/** The stage: its boards, the opening before it with the curtain, the house behind that, and the pit. */
import { clamp, mix, type V } from "../vector";
import { dark, lit, type Palette } from "./looks";
import type { P } from "./outline";
import type { VenuePlan } from "./plan";
import { type Of, toned, type Writer } from "./writer";

export const PIT = 2.3;
/** Where the pit is open, from the front on the left; nothing where there is none. */
export function pitHole({ asked, walls }: VenuePlan): P[] | undefined {
	const { pit, stageWide } = asked;
	if (pit < 0.8) return undefined;
	const half = Math.min(stageWide / 2 + 0.8, walls.half(0.5) - 1);
	const bow = Array.from({ length: 13 }, (_, i): P => {
		const x = mix(half, -half, i / 12);
		return [x, pit - 0.9 * (x / half) ** 2];
	});
	return [[-half, 0.02], [half, 0.02], ...bow];
}
/** Where the players or the set have room: half as wide, from the back to the front. */
export type Room = { half: number; back: number; from: number; y: number };
export function roomOf({ asked, apron, front }: VenuePlan): Room {
	const { stageWide, stageDeep, stageHigh, frame } = asked;
	return frame === "open"
		? { half: stageWide / 2, back: -stageDeep, from: -0.3, y: stageHigh }
		: {
				half: stageWide / 2,
				back: Math.max(front - stageDeep + 2.2, -apron - 11),
				from: -0.8,
				y: stageHigh,
			};
}

export function boards(out: Writer, plan: VenuePlan, look: Palette) {
	const { deck, asked, front, walls } = plan;
	const { stageHigh: y, stageWide, stageDeep, wing } = asked;
	const opening = asked.frame === "proscenium";
	const shape: readonly P[] = opening
		? [
				[-stageWide / 2, 0],
				[stageWide / 2, 0],
				[stageWide / 2, front],
				[stageWide / 2 + wing, front],
				[stageWide / 2 + wing, front - stageDeep],
				[-stageWide / 2 - wing, front - stageDeep],
				[-stageWide / 2 - wing, front],
				[-stageWide / 2, front],
			]
		: deck;
	if (y < 0.02) out.level([shape], 0.004, true, look.boards);
	else {
		out.level([shape], y, true, look.boards);
		// Lines between the boards, and the edge.
		shape.forEach((a, i) => {
			const b = shape[(i + 1) % shape.length]!;
			const middle: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
			if (middle[1] < -0.02 && (!opening || middle[1] < front + 0.01)) return;
			const way: P = [
				middle[1] > -0.02 ? 0 : Math.sign(middle[0]),
				middle[1] > -0.02 ? 1 : 0,
			];
			out.sheet(a, b, [0, y - 0.05], way, look.riser);
			out.sheet(
				[a[0] + way[0] * 0.03, a[1] + way[1] * 0.03],
				[b[0] + way[0] * 0.03, b[1] + way[1] * 0.03],
				[y - 0.05, y],
				way,
				look.cap,
			);
			out.face(
				[
					[a[0], y, a[1]],
					[b[0], y, b[1]],
					[b[0] + way[0] * 0.03, y, b[1] + way[1] * 0.03],
					[a[0] + way[0] * 0.03, y, a[1] + way[1] * 0.03],
				],
				[0, 1, 0],
				look.cap,
			);
		});
	}
	// Steps up to it from the floor, one flight on each side; not where the pit is.
	if (y > 0.2 && !pitHole(plan)) {
		const many = Math.ceil(y / 0.18);
		const wide = Math.min(1.1, stageWide * 0.16);
		for (const s of [-1, 1]) {
			const x = s * (stageWide / 2 - wide / 2 - 0.12);
			if (walls.half(0.5) < Math.abs(x) + wide / 2) continue;
			for (let k = 1; k < many; k++)
				out.box(
					[x - wide / 2, 0, 0],
					[x + wide / 2, (y * k) / many, (many - k) * 0.28],
					look.boards,
					"db",
				);
		}
	}
	if (opening) house(out, plan, look);
}

/** The wall with the opening in it, its frame and curtain, and what one sees of the stage behind. */
export function opening(out: Writer, plan: VenuePlan, look: Palette) {
	const { asked, front, walls, high } = plan;
	const { stageHigh, openHigh, stageWide, curtain, finish } = asked;
	const [wing, w, top] = [
		stageWide / 2,
		walls.half(front + 0.01),
		stageHigh + openHigh,
	];
	for (const s of [-1, 1]) {
		out.sheet([s * wing, front], [s * w, front], [0, high], [0, 1], look.wall);
		out.sheet(
			[s * wing, front],
			[s * wing, front - 0.6],
			[stageHigh, top],
			[-s, 0],
			look.frame,
		);
	}
	out.sheet([-wing, front], [wing, front], [top, high], [0, 1], look.wall);
	out.face(
		[
			[-wing, top, front],
			[wing, top, front],
			[wing, top, front - 0.6],
			[-wing, top, front - 0.6],
		],
		[0, -1, 0],
		look.frame,
	);
	const gilt = finish === "gilt";
	const room = w - wing - 0.05;
	for (const [wide, deep, from] of gilt
		? ([
				[0.55, 0.14, 0],
				[0.24, 0.26, 0.16],
				[0.12, 0.2, 0.62],
			] as const)
		: ([[0.3, 0.1, 0]] as const)) {
		if (from + wide > room) continue;
		const of = from === 0.62 || (gilt && from === 0) ? look.other : look.frame;
		for (const s of [-1, 1]) {
			const [a, b] = [s * (wing + from), s * (wing + from + wide)];
			out.box(
				[Math.min(a, b), 0, front],
				[Math.max(a, b), top + from + wide, front + deep],
				of,
				"bd",
			);
		}
		out.box(
			[-wing - from, top + from, front],
			[wing + from, top + from + wide, front + deep],
			of,
			"blr",
		);
	}
	if (gilt && high - top > 1.6) {
		// A shield over the middle, held by two garlands.
		const y = top + 0.75;
		const ring = (r: number, z: number): V[] =>
			Array.from({ length: 16 }, (_, i) => [
				r * Math.cos((i / 16) * 2 * Math.PI),
				y + r * 1.15 * Math.sin((i / 16) * 2 * Math.PI),
				front + z,
			]);
		const [a, b] = [ring(0.85, 0.3), ring(0.6, 0.5)];
		for (let i = 0; i < 16; i++)
			out.face(
				[a[i]!, a[(i + 1) % 16]!, b[(i + 1) % 16]!, b[i]!],
				[0, 0, 1],
				look.trim,
			);
		out.face(b, [0, 0, 1], look.curtain);
		for (const s of [-1, 1])
			for (let i = 0; i < 9; i++)
				out.rod(
					[
						s * (0.95 + i * 0.3),
						y - 0.3 * Math.sin((i / 9) * Math.PI),
						front + 0.25,
					],
					[
						s * (1.25 + i * 0.3),
						y - 0.3 * Math.sin(((i + 1) / 9) * Math.PI),
						front + 0.25,
					],
					0.09,
					look.trim,
					6,
				);
	}
	// The curtain: two halves drawn to the sides, and what hides its rail.
	const z = front - 0.35;
	const most = wing + 0.4;
	const cover = most * mix(1, 0.13, curtain);
	for (const s of [-1, 1])
		cloth(
			out,
			s * (most - cover),
			s * most,
			[stageHigh + 0.02, top + 0.4],
			z,
			most,
			look.curtain,
		);
	const [n, deep] = [
		Math.round(stageWide / 1.3),
		clamp(openHigh * 0.13, 0.5, 1.5),
	];
	for (let i = 0; i < n; i++) {
		const [a, b] = [mix(-wing, wing, i / n), mix(-wing, wing, (i + 1) / n)];
		const steps = 6;
		for (let k = 0; k < steps; k++) {
			const at = (j: number) => {
				const t = j / steps;
				return {
					x: mix(a, b, t),
					y: top - deep * (0.62 + 0.38 * Math.sin(Math.PI * t)),
					z: z + 0.2 + 0.1 * Math.sin(Math.PI * t),
				};
			};
			const [p, q] = [at(k), at(k + 1)];
			out.face(
				[
					[p.x, p.y, p.z],
					[q.x, q.y, q.z],
					[q.x, top + 0.1, z + 0.16],
					[p.x, top + 0.1, z + 0.16],
				],
				[0, 0, 1],
				look.curtain,
			);
			if (gilt)
				out.face(
					[
						[p.x, p.y - 0.09, p.z + 0.01],
						[q.x, q.y - 0.09, q.z + 0.01],
						[q.x, q.y, q.z + 0.01],
						[p.x, p.y, p.z + 0.01],
					],
					[0, 0, 1],
					look.trim,
				);
		}
	}
}
/** Cloth in folds between two places across the stage: the more it is drawn together, the deeper they are. */
export function cloth(
	out: Writer,
	from: number,
	to: number,
	[y0, y1]: readonly [number, number],
	z: number,
	full: number,
	of: Of,
	towards: 1 | -1 = 1,
) {
	const long = Math.abs(to - from);
	if (long < 0.05) return;
	const folds = Math.max(2, Math.round(Math.max(long / 0.42, full / 0.9)));
	const deep = clamp((0.09 * full) / long, 0.07, 0.24);
	const steps = folds * 6;
	const at = (i: number): P => {
		const t = i / steps;
		return [mix(from, to, t), z + deep * Math.sin(t * folds * 2 * Math.PI)];
	};
	for (let i = 0; i < steps; i++) {
		const [a, b] = [at(i), at(i + 1)];
		const slope = Math.cos(((i + 0.5) / steps) * folds * 2 * Math.PI);
		out.sheet(a, b, [y0, y1], [0, towards], toned(of, 0.9 + 0.16 * slope));
	}
}

/** The house over the stage: black, with cloths that hide its sides, bars with lamps, a pale cloth at the back. */
function house(out: Writer, plan: VenuePlan, look: Palette) {
	const { asked, front } = plan;
	const { stageHigh: y, openHigh, stageWide, stageDeep, set } = asked;
	const [wing, top, back] = [stageWide / 2, y + openHigh, front - stageDeep];
	const black: Of = ["cloth", [0.1, 0.1, 0.11]];
	const n = Math.max(2, Math.floor((stageDeep - 2.5) / 2.8));
	for (let i = 1; i <= n; i++) {
		const z = front - 0.6 - ((stageDeep - 2.2) * i) / (n + 0.4);
		for (const s of [-1, 1])
			cloth(
				out,
				s * (wing - 0.5),
				s * (wing + 1.7),
				[y + 0.02, top + 1.2],
				z,
				2.2,
				black,
			);
		cloth(
			out,
			-wing - 1.7,
			wing + 1.7,
			[top - 0.35, top + 1.6],
			z - 0.05,
			2 * wing,
			black,
		);
		// The bar before it, with its lamps.
		out.rod(
			[-wing - 0.5, top + 0.35, z + 0.8],
			[wing + 0.5, top + 0.35, z + 0.8],
			0.03,
			dark,
			6,
		);
		for (let x = -wing + 0.6; x <= wing - 0.5; x += 1.25) {
			out.rod(
				[x, top + 0.32, z + 0.8],
				[x, top - 0.08, z + 0.7],
				0.11,
				dark,
				8,
			);
			out.rod(
				[x, top - 0.08, z + 0.7],
				[x, top - 0.1, z + 0.695],
				0.09,
				lit.white,
				8,
			);
		}
	}
	const sky: readonly [number, number, number][] =
		set === "play"
			? [
					[0.74, 0.66, 0.55],
					[0.55, 0.62, 0.68],
					[0.34, 0.45, 0.57],
				]
			: [
					[0.3, 0.3, 0.32],
					[0.24, 0.24, 0.26],
					[0.18, 0.18, 0.2],
				];
	const [w, h] = [wing + 1.4, top + 1 - y];
	for (let k = 0; k < 6; k++) {
		const t = (k + 0.5) / 3 - 1e-9;
		const i = Math.min(1, Math.floor(t));
		const [a, b] = [sky[i]!, sky[i + 1]!];
		const f = Math.min(1, t - i);
		out.sheet(
			[-w, back + 1.6],
			[w, back + 1.6],
			[y + (h * k) / 6, y + (h * (k + 1)) / 6],
			[0, 1],
			["cloth", [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]],
		);
	}
	// Seen from the seats it is dark round the edges; the look is for `frame` alone.
	void look;
}
/** The walls and the roof of the tower over the stage. */
export function tower(out: Writer, plan: VenuePlan) {
	const { asked, front } = plan;
	const { stageHigh: y, stageWide, stageDeep, wing, fly, openHigh } = asked;
	const [x, back, top] = [
		stageWide / 2 + wing,
		front - stageDeep,
		y + openHigh,
	];
	const wall: Of = ["plaster", [0.16, 0.16, 0.17]];
	for (const s of [-1, 1]) {
		out.sheet([s * x, front], [s * x, back], [y, fly], [-s, 0], wall);
		out.sheet(
			[s * (stageWide / 2), front - 0.6],
			[s * x, front - 0.6],
			[y, fly],
			[0, -1],
			wall,
		);
	}
	out.sheet(
		[-stageWide / 2, front - 0.6],
		[stageWide / 2, front - 0.6],
		[top, fly],
		[0, -1],
		wall,
	);
	out.sheet([-x, back], [x, back], [y, fly], [0, 1], wall);
	out.level(
		[
			[
				[-x, front],
				[x, front],
				[x, back],
				[-x, back],
			],
		],
		fly,
		false,
		wall,
	);
	// The grid that everything hangs from, and a gallery on each side.
	const grid = fly - 1.6;
	for (let z = back + 0.5; z < front - 0.7; z += 0.8)
		out.box([-x, grid, z], [x, grid + 0.1, z + 0.12], dark, "lr");
	for (const s of [-1, 1])
		for (let h = top + 1; h < grid - 2; h += 4) {
			const [a, b] = [s * x, s * (x - 1.1)];
			out.box(
				[Math.min(a, b), h, back],
				[Math.max(a, b), h + 0.12, front - 0.6],
				dark,
			);
			out.rod([b, h + 1.05, back], [b, h + 1.05, front - 0.6], 0.025, dark, 5);
		}
}

/** The pit: its floor, walls, a door under the stage, the rail before the first row, chairs and desks. */
export function pit(out: Writer, plan: VenuePlan, look: Palette) {
	const hole = pitHole(plan);
	if (!hole) return undefined;
	const { stageHigh } = plan.asked;
	const wall: Of = toned(look.riser, 0.9);
	const under = -1.4;
	const half = hole[1]![0];
	const floor: P[] = [[-half, under], [half, under], ...hole.slice(1)];
	out.level(
		[[...floor.slice(0, 2), ...hole.slice(2), [-half, 0.02]]],
		-PIT,
		true,
		toned(look.floor, 0.8),
	);
	// Under the boards.
	out.sheet(
		[-half, under],
		[half, under],
		[-PIT, stageHigh - 0.05],
		[0, 1],
		wall,
	);
	for (const s of [-1, 1])
		out.sheet([s * half, under], [s * half, 0.02], [-PIT, 0], [-s, 0], wall);
	out.box(
		[-0.5, -PIT, under],
		[0.5, -PIT + 2.05, under + 0.06],
		look.door,
		"bd",
	);
	const ring = hole.slice(1);
	for (let i = 1; i < ring.length; i++) {
		const [a, b] = [ring[i - 1]!, ring[i]!];
		const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
		const long = Math.hypot(dx, dz) || 1;
		const o: P = [dz / long, -dx / long];
		out.sheet(a, b, [-PIT, 0.02], [-o[0], -o[1]], wall);
		const off = (p: P, by: number): P => [p[0] + o[0] * by, p[1] + o[1] * by];
		// The rail towards the audience.
		out.sheet(a, b, [0, 0.85], [-o[0], -o[1]], look.rail);
		out.sheet(off(a, 0.1), off(b, 0.1), [0, 0.85], o, look.rail);
		const [p, q, r, s] = [
			off(a, -0.03),
			off(b, -0.03),
			off(b, 0.13),
			off(a, 0.13),
		];
		out.face(
			[p, q, r, s].map(([x, z]): V => [x, 0.86, z]),
			[0, 1, 0],
			look.cap,
		);
		out.sheet(p, q, [0.8, 0.86], [-o[0], -o[1]], look.cap);
		out.sheet(s, r, [0.8, 0.86], o, look.cap);
	}
	const last = ring.at(-1)!;
	out.sheet(last, [-half, 0.02], [-PIT, 0.02], [1, 0], wall);
	return { half, deep: plan.asked.pit };
}
