/** What stands on the island's hill (./hill.ts): the temple of Poseidon, its court with the two springs, and what grows on the terraces. */
import { quad, toned, within } from "../house/pieces";
import type { V } from "../vector";
import { cornice, frieze, painted, type Style, water } from "./house";
import { ball, bowl, hanging, pot } from "./goods";
import {
	BACK,
	BLACK,
	block,
	type Built,
	bush,
	type Chance,
	cut,
	flat,
	frame,
	type Frame,
	FRONT,
	glow,
	LEFT,
	type Look,
	metal,
	opening,
	type P,
	pane,
	pierced,
	raised,
	RIGHT,
	rim,
	risen,
	sideOf,
	sign,
	slabs,
	smooth,
	WHITE,
	wider,
} from "./kit";
import { around, type Plan, RISE, TREAD } from "./plan";
import { lampPost, rill, seat, type Tones } from "./works";

const HERE = frame([0, 0, 0]);
/** Where the two springs rise, beside the way to the temple; the warm one steams. */
export const springsOf = (plan: Plan) => {
	const z = (plan.court + plan.temple.z0) / 2 + 0.6;
	return [
		{ name: "cold", x: -13.5 * plan.k, z, r: 3.5 * plan.k },
		{ name: "warm", x: 13.5 * plan.k, z, r: 3.5 * plan.k },
	] as const;
};

/** Where the four piers of the roof over a spring stand, from its middle. */
export const roofPiers = ({ r }: { r: number }): P[] =>
	[-1, 1].flatMap((u) => [-1, 1].map((v): P => [u * r * 0.92, v * r * 0.92]));

/** How high the parts of the temple are over its floor, and how far each stands back from the one below. */
const TIERS = [
	{ h: 9.2, in: 0 },
	{ h: 4.4, in: 1.5 },
	{ h: 3.4, in: 3 },
	{ h: 2.6, in: 4.5 },
] as const;
/** The niche in its front where the god stands. */
const NICHE = { w: 5.2, h: 8.1, deep: 2.6 } as const;
/** Where the god's feet are, in the temple's own frame: its front's middle at the floor, looking out. */
export const godAt = (plan: Plan): V => [
	0,
	plan.temple.y + 1.3,
	plan.temple.z0 - 1.55,
];

function temple(
	out: Built,
	plan: Plan,
	[, high, band]: Tones["island"],
	look: Look,
	fine: boolean,
) {
	const { half, z0, z1, y } = plan.temple;
	const f = frame([0, y, z0 - 1.6]);
	const bound = look.band ? metal(band) : cut(high, 3);
	const pale = cut(high, 3);
	const stone = cut(high, 2, 3);
	const long = z0 - z1 - 2.6;
	// Steps all round it, as many as there are to the floor.
	const ground = plan.summit;
	const steps = Math.round((y - ground) / RISE);
	for (let k = 0; k < steps; k++) {
		const off = (steps - k) * TREAD;
		const line = block(
			half * 2 + off * 2,
			z0 - z1 + off * 2,
			0.8,
			0,
			(z0 + z1) / 2,
		);
		risen(
			out,
			HERE,
			line,
			[
				[0, ground + k * RISE],
				[0, ground + (k + 1) * RISE, cut(toned(WHITE, 0.96), 1, k)],
			],
			{ lid: slabs() },
		);
	}
	let foot = 0;
	const style: Style = {
		low: WHITE,
		high,
		band: look.band && band,
		green: look.green,
		flow: look.flow,
		detail: fine ? 2 : 1,
	};
	for (const [n, { h, in: back }] of TIERS.entries()) {
		const line = block(
			(half - 0.7 - back) * 2,
			long - back * 2.2,
			1 - 0.2 * n,
			0,
			-long / 2,
		);
		const lean = h * 0.045;
		if (n)
			risen(out, f, line, [
				[0, foot],
				[-lean, foot + h, stone],
			]);
		if (n === 1 && fine)
			for (const k of [FRONT, LEFT, RIGHT, BACK]) {
				// The rings of land and water, on the blue of the sea.
				const side = sideOf(f, line, k, [0, foot], [-lean, foot + h]);
				const [y, r] = [h * 0.47, h * 0.3];
				const wide = side.top - 0.7;
				for (const s of [-1, 1])
					frieze(
						out,
						side.f,
						s < 0 ? [-wide, -r * 1.5] : [r * 1.5, wide],
						y - r * 0.42,
						bound,
						r * 0.84,
					);
				const panel: P[] = Array.from({ length: 24 }, (_, i) => [
					Math.cos((i * Math.PI) / 12) * r * 1.22,
					y + Math.sin((i * Math.PI) / 12) * r * 1.22,
				]);
				raised(out, side.f, panel, 0.07, painted);
				rim(out, side.f, panel, 0.13, 0.13, bound);
				sign(out, side.f, [0, y], r, bound, 0.1, 32);
			}
		if (n > 1 && fine)
			for (const k of [FRONT, LEFT, RIGHT, BACK]) {
				const side = sideOf(f, line, k, [0, foot], [-lean, foot + h]);
				if (n === 2) {
					const wide = side.top - 0.8;
					frieze(out, side.f, [-wide, wide], h * 0.3, bound, h * 0.36);
					continue;
				}
				// A row of windows with light in them: from the sea one sees the temple by night.
				const many = Math.max(3, Math.round(side.top / 0.75));
				for (let i = 0; i < many; i++) {
					const x = ((i + 0.5) / many - 0.5) * (side.top * 2 - 1);
					const slot = opening(x, h * 0.2, 0.55, h * 0.56, 0.2, 0.03);
					raised(out, side.f, slot, 0.015, pane(i));
					rim(out, side.f, slot, 0.16, 0.12, pale);
				}
			}
		if (!n) {
			risen(
				out,
				f,
				line,
				[
					[0.25, 0],
					[0.25, 0.7, cut(BLACK, 2)],
					[0, 0.95, cut(BLACK, 3)],
				],
				{ but: (k) => k === FRONT },
			);
			risen(
				out,
				f,
				line,
				[
					[0, 0],
					[-lean, h, stone],
				],
				{ but: (k) => [FRONT, LEFT, RIGHT, BACK].includes(k) },
			);
			// The front: a niche for the god, and on both sides of it water that falls the whole height of the wall.
			const front = sideOf(f, line, FRONT, [0, 0], [-lean, h]);
			const niche = opening(0, 0.02, NICHE.w, NICHE.h, 1.05, 0.22);
			const grooves = [-1, 1].map((s) =>
				opening(s * 4.75, 0.9, 1.5, h - 1.9, 0.35, 0.05),
			);
			pierced(
				out,
				front,
				[
					{
						line: niche,
						deep: NICHE.deep,
						back: smooth(toned(BLACK, 1.1), 7),
						open: 0.45,
					},
					...grooves.map((line) => ({
						line,
						deep: 0.55,
						back: look.flow > 0 ? water(2) : cut(BLACK, 3),
						open: 0.7,
					})),
				],
				stone,
			);
			rim(out, front.f, niche, 0.72, 0.5, pale, true);
			rim(out, front.f, niche, 0.17, 0.56, bound, true, 0.5);
			for (const line of grooves) {
				rim(out, front.f, line, 0.34, 0.3, pale);
				rim(out, front.f, line, 0.09, 0.34, bound, false, 0.3);
			}
			sign(out, front.f, [0, h - 0.52], 0.42, bound, 0.03);
			for (const s of [-1, 1])
				frieze(
					out,
					front.f,
					s < 0 ? [-front.top + 0.5, -0.75] : [0.75, front.top - 0.5],
					h - 0.8,
					bound,
					0.56,
				);
			// Behind the god a tall sun of metal, and light on both sides of him.
			sign(
				out,
				within(front.f, [0, 5.3, -NICHE.deep + 0.05]),
				[0, 0],
				1.75,
				bound,
				0.03,
				32,
			);
			for (const s of [-1, 1])
				hanging(out, front.f, [s * 1.95, NICHE.h - 0.5, -1.2], 1.9, 0.24);
			for (const k of [LEFT, RIGHT, BACK]) {
				const side = sideOf(f, line, k, [0, 0], [-lean, h]);
				const wide = side.low * 2;
				const many = Math.round(wide / 4.4);
				const slots = Array.from({ length: many }, (_, i) => {
					const x = -wide / 2 + (wide * (i + 0.5)) / many;
					return {
						line: opening(x, 2.6, 0.8, 4.2, 0.28, 0.04),
						deep: 0.7,
						back: pane(i * 7 + k),
					};
				});
				pierced(out, side, slots, stone);
				for (const it of slots) {
					rim(out, side.f, it.line, 0.3, 0.16, pale);
					if (look.band)
						rim(out, side.f, it.line, 0.06, 0.19, bound, false, 0.16);
				}
				frieze(
					out,
					side.f,
					[-side.top + 0.5, side.top - 0.5],
					h - 0.8,
					bound,
					0.56,
				);
				// Heavy piers between them, with a groove of water in each second one.
				for (let i = 0; i <= many; i++) {
					const x = -wide / 2 + (wide * i) / many;
					const own = within(side.f, [
						Math.max(-wide / 2 + 0.75, Math.min(wide / 2 - 0.75, x)),
						0,
						0,
					]);
					risen(
						out,
						own,
						block(1.25, 1, 0.24, 0, 0.12),
						[
							[0.12, 0],
							[0.12, 0.95, cut(BLACK, 3)],
							[0, 1.05, cut(BLACK, 3)],
							[-0.12, side.high - 0.35, cut(high, 1, i)],
							[0, side.high - 0.2, pale],
						],
						{ but: (b) => b === BACK },
					);
				}
			}
		}
		foot = cornice(out, f, wider(line, -lean), foot + h, style, {
			proud: 0.42 - 0.08 * n,
			lid: slabs(),
		});
	}
	turnedCrown(out, f, foot, long, bound);
	// The pedestal under the god, and lamps before him.
	const god = godAt(plan);
	risen(
		out,
		HERE,
		block(2.5, 1.9, 0.4, god[0], god[2] - 0.1),
		[
			[0.18, y],
			[0.18, y + 0.25, cut(BLACK, 3)],
			[0, y + 0.3, cut(BLACK, 3)],
			[-0.05, god[1] - 0.2, smooth(toned(BLACK, 1.05), 3)],
			[0.08, god[1] - 0.12, bound],
			[0.08, god[1], bound],
		],
		{ lid: smooth(WHITE) },
	);
	for (const s of [-1, 1])
		lampPost(
			out,
			frame([s * 3.5, y, z0 - 0.7]),
			{ ...look, band: look.band && band },
			2.5,
		);
	// What falls beside him fills two long basins, and runs from there to the court.
	for (const s of [-1, 1]) {
		const own = frame([s * 4.8, y, z0 - 0.86]);
		const line = block(2.5, 1.3, 0.25);
		risen(out, own, line, [
			[0.05, 0],
			[0.05, 0.62, smooth(toned(BLACK, 1.1), 11)],
			[0.1, 0.64, bound],
			[0.1, 0.72, bound],
		]);
		const inner = wider(line, -0.2);
		inner.forEach((a, k) => {
			const b = inner[(k + 1) % inner.length]!;
			const [p, q] = [
				wider(line, 0.1)[k]!,
				wider(line, 0.1)[(k + 1) % line.length]!,
			];
			quad(
				out,
				own,
				[
					[p[0], 0.72, p[1]],
					[q[0], 0.72, q[1]],
					[b[0], 0.72, b[1]],
					[a[0], 0.72, a[1]],
				],
				smooth(WHITE),
			);
			quad(
				out,
				own,
				[
					[b[0], 0.3, b[1]],
					[a[0], 0.3, a[1]],
					[a[0], 0.72, a[1]],
					[b[0], 0.72, b[1]],
				],
				smooth(WHITE),
			);
		});
		flat(out, own, inner, 0.62, look.flow > 0 ? water(3) : slabs());
	}
}
/** On the top of all a great bowl with a light in it. */
function turnedCrown(
	out: Built,
	f: Frame,
	y: number,
	long: number,
	bound: ReturnType<typeof metal>,
) {
	bowl(out, f, [0, y, -long / 2], 1.75, bound);
	ball(out, f, [0, y + 1.85, -long / 2], 0.85, glow(true), 1.2, 9);
	for (const k of [0.29, 0.71]) bowl(out, f, [0, y, -long * k], 0.7, bound);
}
/** A spring: a round basin of three steps, water that wells up in it, and a low roof on four piers over it. */
function spring(
	out: Built,
	{ x, z, r }: ReturnType<typeof springsOf>[number],
	y: number,
	[, high, band]: Tones["island"],
	look: Look,
	chance: Chance,
) {
	const f = frame([x, y, z]);
	const round = (r: number): P[] =>
		Array.from({ length: 16 }, (_, k) => [
			Math.sin((k / 16) * Math.PI * 2) * r,
			Math.cos((k / 16) * Math.PI * 2) * r,
		]);
	const bound = look.band ? metal(band) : cut(high, 3);
	const outline = round(r);
	risen(out, f, outline, [
		[0.68, 0],
		[0.68, 0.14, slabs()],
		[0.34, 0.14, slabs()],
		[0.34, 0.28, slabs()],
		[0, 0.28, slabs()],
		[0, 0.66, smooth(toned(BLACK, 1.1), 5)],
		[0.06, 0.68, bound],
		[0.06, 0.76, bound],
		[-0.34, 0.76, smooth(high)],
		[-0.34, 0.4, smooth(high)],
	]);
	flat(out, f, wider(outline, -0.34), 0.62, look.flow > 0 ? water(0) : slabs());
	// It wells up in the middle, over a stone.
	if (look.flow > 0) {
		const own = Array.from(
			{ length: 5 },
			(_, k) =>
				[1.15 - 0.23 * k, 0.615 + 0.15 * Math.sin((k / 4) * 1.5)] as const,
		);
		for (let i = 1; i < own.length; i++) {
			const [a, b] = [own[i - 1]!, own[i]!];
			for (let k = 0; k < 10; k++) {
				const [s, t] = [(k / 10) * Math.PI * 2, ((k + 1) / 10) * Math.PI * 2];
				quad(
					out,
					f,
					[
						[Math.cos(t) * a[0], a[1], Math.sin(t) * a[0]],
						[Math.cos(s) * a[0], a[1], Math.sin(s) * a[0]],
						[Math.cos(s) * b[0], b[1], Math.sin(s) * b[0]],
						[Math.cos(t) * b[0], b[1], Math.sin(t) * b[0]],
					],
					water(3),
				);
			}
		}
	}
	const [h, off] = [4.1, r * 0.92];
	for (const [u, v] of roofPiers({ r })) {
		const pier = block(0.95, 0.95, 0.2, u, v);
		risen(out, f, pier, [
			[0.12, 0],
			[0.12, 0.5, cut(BLACK, 3)],
			[0, 0.6, cut(BLACK, 3)],
			[-0.08, h - 0.3, cut(high, 0, 4)],
			[0.08, h - 0.16, bound],
			[0.08, h, bound],
		]);
		hanging(out, f, [u * 0.55, h, v * 0.55], 0.7, 0.18);
	}
	const eaves = block(off * 2 + 1.9, off * 2 + 1.9, 0.7);
	const eye = round(r * 0.6).toReversed();
	risen(out, f, eaves, [
		[-0.25, h],
		[0, h + 0.14, cut(high, 3)],
		[0, h + 0.5, cut(high, 1, 2)],
		[0.05, h + 0.52, bound],
		[0.05, h + 0.62, bound],
		[-0.2, h + 0.68, cut(high, 3)],
	]);
	// Its middle is open to the sky.
	for (const [level, up] of [
		[h, false],
		[h + 0.68, true],
	] as const) {
		const outer = wider(eaves, up ? -0.2 : -0.25);
		for (let k = 0; k < 16; k++) {
			const on = (i: number): P => {
				const [px, pz] = eye[i % 16]!;
				const l = Math.max(
					...outer.map((p, n) => {
						const q = outer[(n + 1) % outer.length]!;
						const [nx, nz] = [-(q[1] - p[1]), q[0] - p[0]];
						const w = Math.hypot(nx, nz);
						return (px * nx + pz * nz) / w / ((p[0] * nx + p[1] * nz) / w);
					}),
				);
				return [px / l, pz / l];
			};
			const [a, b, c, d] = [eye[k]!, eye[(k + 1) % 16]!, on(k + 1), on(k)];
			const four: [V, V, V, V] = [
				[d[0], level, d[1]],
				[c[0], level, c[1]],
				[b[0], level, b[1]],
				[a[0], level, a[1]],
			];
			quad(
				out,
				f,
				up ? four : (four.toReversed() as [V, V, V, V]),
				up ? slabs() : cut(high, 3),
				{ open: [0.7, 0.7, 0.9, 0.9] },
			);
		}
	}
	eye.forEach((a, k) => {
		const b = eye[(k + 1) % 16]!;
		quad(
			out,
			f,
			[
				[a[0], h, a[1]],
				[b[0], h, b[1]],
				[b[0], h + 0.68, b[1]],
				[a[0], h + 0.68, a[1]],
			],
			cut(high, 3),
		);
	});
	for (let k = 0; k < 4; k++) {
		const a = Math.PI / 4 + (k * Math.PI) / 2;
		const p: V = [
			Math.sin(a) * (off * 1.42 + 1.4),
			0,
			Math.cos(a) * (off * 1.42 + 1.4),
		];
		pot(out, f, p, 0.42);
		bush(
			out,
			f,
			[p[0], 0.55, p[2]],
			{
				r: 0.5,
				h: 0.95,
				many: Math.round(520 * look.green),
				flowers: 0.12,
				long: 0.082,
			},
			chance,
		);
	}
}
/** All that lies on the island but for its trees; `fine`: with all that is small. */
export function island(
	out: Built,
	plan: Plan,
	tones: Tones,
	look: Look,
	chance: Chance,
	fine: boolean,
) {
	const y = plan.summit;
	const [, high, band] = tones.island;
	const bound = { ...look, band: look.band && band };
	temple(out, plan, tones.island, look, fine);
	const middle = plan.temple.z0 + 1.9;
	const top = y + 0.03;
	for (const it of springsOf(plan)) {
		spring(out, it, top, tones.island, look, chance);
		const s = Math.sign(it.x);
		// From the spring to the way's own water, and out to where it goes down the hill.
		rill(out, [it.x - s * (it.r + 0.6), it.z], [s * 4.6, it.z], top, 0.7, look);
		rill(
			out,
			[s * 4.6, it.z - 0.35],
			[s * 4.6, plan.court - 0.1],
			top,
			0.8,
			look,
		);
		rill(
			out,
			[it.x, it.z + it.r + 0.6],
			[it.x, plan.cascades[0]!.steps[0]!.back],
			top,
			2.2 * plan.k,
			look,
		);
		// And from the god's basins into it.
		rill(out, [s * 4.6, middle], [s * 4.6, it.z + 0.1], top, 0.8, look);
	}
	// A long basin in the middle, for the temple to be seen in.
	const pool = block(
		4.6,
		plan.court - middle - 4.4,
		0.6,
		0,
		(plan.court + middle) / 2 - 0.4,
	);
	const f = frame([0, top, 0]);
	risen(out, f, pool, [
		[0.26, 0],
		[0.26, 0.2, smooth(toned(BLACK, 1.1), 2)],
		[0.3, 0.21, bound.band ? metal(band) : slabs()],
		[0.3, 0.27, bound.band ? metal(band) : slabs()],
		[0, 0.27, smooth(high)],
		[0, 0.08, smooth(high)],
	]);
	flat(out, f, pool, 0.2, look.flow > 0 ? water(0) : slabs());
	if (!fine) return;
	for (const s of [-1, 1]) {
		for (const z of [plan.court - 1.4, middle + 0.6])
			lampPost(out, frame([s * 3.35, top, z]), bound, 3);
		for (const u of [0.32, 0.68])
			seat(
				out,
				frame(
					[s * 3.6, top, middle + (plan.court - middle) * u],
					(s * Math.PI) / 2,
				),
				2.2,
			);
		for (let k = 0; k < 4; k++) {
			const own = frame([
				s * (plan.temple.half + 2.8 + k * 2.6),
				top,
				plan.temple.z0 - 2.4,
			]);
			pot(out, own, [0, 0, 0], 0.4);
			bush(
				out,
				own,
				[0, 0.52, 0],
				{
					r: 0.5,
					h: 0.9,
					many: Math.round(430 * look.green),
					flowers: k % 2 ? 0.18 : 0,
					long: 0.082,
					tone: k,
				},
				chance,
			);
		}
	}
	// Low bushes and flowers under the trees, and along the edges of the terraces some that hang over.
	const low = (x: number, z: number, more: number) =>
		bush(
			out,
			frame([x, plan.floorAt(x, z)!, z]),
			[0, 0, 0],
			{
				r: 0.4 + 0.5 * chance() + more,
				h: 0.35 + 0.5 * chance() + more,
				many: 90,
				flowers: chance() < 0.4 ? 0.25 : 0,
				long: 0.17,
				tone: Math.floor(chance() * 4),
			},
			chance,
		);
	for (let k = 0; k < Math.round(260 * look.green); k++) {
		const [x, z] = around(
			plan.lands.island.r1 * Math.sqrt(chance()),
			chance() * Math.PI * 2,
		);
		if (openGround(plan, x, z)) low(x, z, 0);
	}
}
/** Whether something may grow there on the island: not on the court, the ways, by the walls, in the water that comes down, or by the temple. */
export function openGround(plan: Plan, x: number, z: number, off = 0.8) {
	const { half, z0, z1 } = plan.temple;
	const aside = Math.abs(x);
	if (Math.hypot(x, z) > plan.channels.island.r0 - 1.6 - off) return false;
	if (z > plan.court - 1 && aside < plan.paved + off) return false;
	for (const { c, r } of plan.hill) {
		const over = Math.hypot(x, z - c) - r;
		// (Along its edge one walks.)
		if (over > -1.9 - off && over < 0.5 + off * 0.6) return false;
	}
	for (const it of plan.cascades)
		if (Math.abs(x - it.x) < it.half + off && z > it.steps[0]!.back - 1 - off)
			return false;
	const { c, r } = plan.hill.at(-1)!;
	if (Math.hypot(x, z - c) > r) return true;
	if (z > z0 - 4.6 - off) return false;
	return !(aside < half + 2.6 + off && z > z1 - 2.6 - off);
}
