/** Three-masted barque. Stations and spar proportions follow Darling's elevation of the Beagle. */
import { add, mix, type V } from "../vector";
import { boats, type BoatKind } from "./index";
import { hull, rimAt } from "./hull";
import { both } from "./outfit";
import {
	bone,
	brass,
	glass,
	iron,
	paint,
	red,
	teak,
	type Painter,
} from "./paint";
import { cloth, line, triangle } from "./canvas";
import type { Piece } from "./shaped";
import type { ShipPlan } from "./ship";

const tar: V = [0.043, 0.031, 0.021],
	hemp: V = [0.29, 0.193, 0.117],
	mastWood: V = [0.52, 0.29, 0.112],
	cotton: V = [0.924, 0.843, 0.672],
	ochre: V = [0.59, 0.357, 0.145];

/** Use the open rowing hull and mouldings for both cutters and double-ended whale boats. */
function tender(
	long: number,
	wide: number,
	form: "whaler" | "nested" | "open" | "dinghy",
) {
	const p = paint();
	const pointed = form === "whaler";
	const own: BoatKind = {
		...boats.rowing,
		long,
		wide,
		draught: wide * 0.148,
		side: wide * 0.243,
		bow: wide * 0.112,
		stern: wide * (pointed ? 0.105 : 0.055),
		square: pointed ? [0.024, 0.018] : boats.rowing.square,
	};
	const ext = paint();
	hull(own, ext.out, p.out);
	p.colour(teak);
	const offset = p.out.position.length / 3;
	p.out.position.push(...ext.out.position);
	p.out.normal.push(...ext.out.normal);
	p.out.index.push(...ext.out.index.map((i) => i + offset));
	p.colour(bone);
	for (const s of both) {
		for (let j = 0; j < 16; j++) {
			const a = rimAt(own, j / 16, s),
				b = rimAt(own, (j + 1) / 16, s);
			p.pipe(iron, a, b, 0.077, 5);
			p.pipe(ochre, add(a, [0, -0.06, 0]), add(b, [0, -0.06, 0]), 0.046, 5);
		}
	}
	if (form !== "nested") {
		for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
			const [x, y, z] = rimAt(own, t, 1);
			p.box(teak, [0, y - 0.12, z], [x * 1.96, 0.064, 0.23]);
		}
		for (const s of both)
			p.pipe(
				mastWood,
				[s * wide * 0.19, wide * 0.36, -long * 0.31],
				[s * wide * 0.08, wide * 0.36, long * 0.33],
				0.053,
				6,
			);
	}
	if (form === "dinghy")
		for (const v of [p.out.position, p.out.normal])
			for (let i = 0; i < v.length; i += 3)
				[v[i], v[i + 2]] = [v[i + 2]!, -v[i]!];
	return p.out;
}

/** FitzRoy, Narrative II, p.82. The skids keep the quarterdeck clear beneath the boats. */
function shipBoats(p: Painter, plan: ShipPlan) {
	const { long, wide, outfit } = plan.asked,
		beam = wide / 2,
		y = plan.deck.floor;
	const survey = outfit === "survey",
		u = long / 27.5;
	const z = (t: number) => long * (t - 0.5);
	const pieces: Piece[] = [];
	function mount(name: string, surface: Piece["surface"], at: V) {
		pieces.push({ id: "boat-" + name, host: "deckwork", surface, at });
	}
	const centre = z(0.606);
	for (const s of both)
		p.box(teak, [0, y + 0.12, centre + s * 2.15 * u], [2.31, 0.24, 0.21]);
	mount("yawl", tender(8.4 * u, 2.36, survey ? "nested" : "open"), [
		0,
		y + 0.19,
		centre,
	]);
	if (!survey) return pieces;
	mount("cutter", tender(6.05 * u, 1.67, "open"), [0, y + 0.72, centre]);
	const longBoat = tender(8.53 * u, 1.86, "whaler");
	const quarterBoat = tender(7.62 * u, 1.69, "whaler");
	for (const s of both) {
		mount("skid-" + s, longBoat, [s * 1.26, y + 2.92, z(0.216)]);
		mount("quarter-" + s, quarterBoat, [s * (beam + 1.07), y + 2.31, z(0.172)]);
		for (const t of [0.109, 0.312]) {
			const a = z(t);
			if (s === 1) p.box(teak, [0, y + 2.84, a], [beam * 1.95, 0.21, 0.19]);
			const post: V = [s * (beam - 0.17), y + 2.83, a];
			p.pipe(teak, [post[0], y, a], post, 0.146);
			p.pipe(
				teak,
				add(post, [0, -0.51, 0]),
				add(post, [-s * 0.74, 0, 0]),
				0.114,
			);
			const tip: V = [s * (beam + 1.07), y + 3.91, a - long * 0.04];
			const knee: V = [s * (beam - 0.17), y + 3.57, tip[2]];
			p.pipe(
				teak,
				[s * (beam * (t < 0.2 ? 0.855 : 1) - 0.16), y, knee[2]],
				knee,
				0.149,
			);
			p.pipe(teak, knee, tip, 0.163, 8, 0.114);
			p.pipe(tar, tip, add(tip, [0, -0.97, 0]), 0.057, 5);
			p.pipe(hemp, tip, [s * 1.2, y + 3.69, a], 0.04, 5);
		}
		const boom: V = [s * 1.12, y + 3.39, z(-0.052)];
		p.pipe(teak, [s * 1.12, y + 2.63, plan.bridge.back + 0.41], boom, 0.148);
		p.pipe(tar, boom, add(boom, [0, -1.13, 0]), 0.05, 5);
	}
	mount("dinghy", tender(3.91 * u, 1.32, "dinghy"), [0, y + 1.82, z(-0.052)]);
	return pieces;
}

export function barqueDeck(p: Painter, plan: ShipPlan) {
	const { sections, asked, tint, deck } = plan,
		y = deck.floor,
		beam = asked.wide / 2;
	const z = (t: number) => asked.long * (t - 0.5);
	const forecastle = z(0.823);
	for (let i = 1; i < sections.length; i++) {
		const a = sections[i - 1]!,
			b = sections[i]!;
		const raised = a.z >= forecastle;
		const h = raised ? 1.36 : 0.97;
		if (raised)
			p.panel(
				teak,
				[-a.half, a.top + 0.68, a.z],
				[-b.half, b.top + 0.68, b.z],
				[b.half, b.top + 0.68, b.z],
				[a.half, a.top + 0.68, a.z],
			);
		for (const s of both) {
			const A: V = [s * a.half, a.top, a.z],
				B: V = [s * b.half, b.top, b.z];
			const along = (t: number, dy: number, inset = 0): V =>
				add(line(A, B, t), [-s * inset, dy, 0]);
			const plank = (
				color: V,
				low: number,
				high: number,
				side: number,
				inset: number,
			) => {
				const [l, r] = side > 0 ? [0, 1] : [1, 0];
				p.panel(
					color,
					along(l, low, inset),
					along(l, high, inset),
					along(r, high, inset),
					along(r, low, inset),
				);
			};
			plank(tint, 0, 0.19, s, 0);
			plank(bone, 0.19, 0.68, s, 0);
			plank(tint, 0.68, h, s, 0);
			plank(teak, 0, h, -s, 0.06);
			for (const [level, width, paint] of [
				[h, 0.138, teak],
				[h - 0.076, 0.036, brass],
				[0.15, 0.072, tar],
				[-0.28, 0.058, iron],
				[-0.64, 0.064, tar],
			] as const)
				p.pipe(paint, along(0, level), along(1, level), width, 6);
			const count = Math.ceil((b.z - a.z) / 1.06);
			for (let k = 0; k < count; k++)
				p.pipe(
					teak,
					along(k / count, 0, 0.08),
					along(k / count, h, 0.08),
					0.105,
					4,
				);
		}
	}
	// The head rails carry the sprit clear of the stem. The rudder hangs under the counter.
	const stem: V = [0, sections.at(-1)!.top + 1.32, z(1)];
	const knee: V = [0, y + 2.486, z(1.068)];
	p.pipe(teak, [0, y - 0.97, z(0.988)], stem, 0.245, 9);
	p.pipe(tint, [0, y - 0.38, z(0.992)], knee, 0.31, 9, 0.142);
	for (const s of both) {
		const root: V = [s * beam * 0.51, y + 1.46, z(0.951)];
		const mid: V = [s * 0.497, y + 1.195, z(1.019)];
		for (const h of [-0.336, 0, 0.331]) {
			const v: V = [0, h, 0];
			p.pipe(teak, add(root, v), add(mid, v), 0.082, 6);
			p.pipe(ochre, add(mid, v), add(knee, v), 0.081, 6);
		}
		p.pipe(teak, add(mid, [0, -0.373, 0]), add(mid, [0, 0.394, 0]), 0.137);
	}
	const stern = sections[0]!;
	p.box(teak, [0, y - 1.36, stern.z + 0.017], [0.237, 2.72, 0.654]);
	for (const h of [0.375, 1.126, 1.957])
		p.box(iron, [0, y - h, stern.z + 0.017], [0.281, 0.128, 0.706]);
	p.box(tint, [0, stern.top + 0.46, stern.z], [stern.half * 2, 0.92, 0.14]);
	p.box(
		bone,
		[0, stern.top + 0.435, stern.z - 0.081],
		[stern.half * 2, 0.49, 0.05],
	);
	for (const s of both) {
		const corner: V = [
			s * (plan.bridge.half + 0.18),
			y + plan.bridge.high + 0.31,
			plan.bridge.back - 0.19,
		];
		const top = add(corner, [0, 0.588, 0]);
		for (let k = 0; k <= 7; k++) {
			const step: V = [0, 0, k * 0.831];
			p.pipe(teak, add(corner, step), add(top, step), 0.072, 6);
		}
		for (const h of [0, 0.27]) {
			const a = add(top, [0, -h, 0]);
			p.pipe(teak, a, add(a, [0, 0, 5.82]), 0.077, 6);
		}
		p.pipe(
			teak,
			[s * beam * 0.38, y + 1.32, z(0.908)],
			[s * beam * 0.46, y + 1.31, z(0.967)],
			0.172,
		);
		p.pipe(
			tar,
			[s * beam * 0.46, y + 1.31, z(0.967)],
			[s * beam * 0.79, y - 0.29, z(0.926)],
			0.086,
			6,
		);
	}
	if (asked.outfit === "survey") {
		for (const s of both)
			for (const t of [0.264, 0.355, 0.716]) {
				const at = z(t),
					x = beam * s;
				p.box(tar, [x, y + 0.437, at], [0.168, 0.647, 0.746]);
				p.box(teak, [x - s * 0.54, y + 0.213, at], [1.07, 0.34, 0.525]);
				p.pipe(
					brass,
					[x - s * 0.98, y + 0.428, at],
					[x + s * 0.51, y + 0.477, at],
					0.246,
					10,
					0.173,
				);
				p.pipe(
					iron,
					[x + s * 0.48, y + 0.477, at],
					[x + s * 0.565, y + 0.477, at],
					0.196,
					10,
				);
			}
		p.box(teak, [-1.19, y + 0.94, z(0.865)], [0.63, 0.54, 1.04]);
		p.pipe(
			iron,
			[-1.19, y + 1.23, z(0.844)],
			[-1.36, y + 1.32, z(0.906)],
			0.363,
			10,
			0.249,
		);
		for (const s of both) {
			const x = s * 1.54,
				up = y + plan.bridge.high + 0.33,
				at = z(0.173);
			p.box(teak, [x, up + 0.132, at], [0.84, 0.264, 1.39]);
			p.box(glass, [x, up + 0.269, at], [0.72, 0.035, 1.28]);
			for (let k = -2; k <= 2; k++)
				p.box(brass, [x, up + 0.304, at + k * 0.24], [0.78, 0.058, 0.038]);
		}
	}
	return shipBoats(p, plan);
}

/** Shrouds rise to the tops, stays run fore and aft. Only the lower masts survive a wreck. */
export function barqueRig(
	lower: Painter,
	roof: Painter,
	p: Painter,
	sheets: Painter,
	plan: ShipPlan,
) {
	const { sails, deck, bridge, asked } = plan;
	if (!sails) return;
	const { long: L, wide, canvas } = asked,
		H = sails.height,
		Y = deck.floor;
	const set = canvas === "set",
		furled = canvas === "furled";
	const station = [sails.mizzen, sails.main, sails.fore];
	const mast = (j: number, f: number): V => [
		0,
		Y + H * [0.56, 1, 0.932][j]! * f,
		L * (station[j]! - 0.5) - H * f * [0.019, 0.032, 0.016][j]!,
	];
	const rope = (a: V, b: V, w = 0.036, c: V = tar) => p.pipe(c, a, b, w, 5);
	const tack = (u: number): V => [
		0,
		Y + 1.37 + L * 0.152 * u,
		mix(L * 0.444, L / 2 + sails.head, u),
	];
	lower.pipe(mastWood, tack(-0.145), tack(0.395), 0.485, 10, 0.347);
	p.pipe(mastWood, tack(0.376), tack(1), 0.352, 10, 0.108);
	for (const t of [0.101, 0.176, 0.251, 0.33, 0.382, 0.428, 0.674, 0.962])
		p.pipe(
			tar,
			tack(t),
			tack(t + 0.011),
			t < 0.4 ? 0.498 : 0.454 - 0.286 * t,
			9,
		);
	const dolphin = add(tack(0.426), [0, -L * 0.096, 0.41]);
	p.pipe(mastWood, tack(0.426), dolphin, 0.139, 8, 0.081);
	rope(dolphin, tack(0.99));
	rope(dolphin, [0, Y - 0.69, L * 0.49]);
	for (const s of both) {
		for (const t of [0.44, 0.71, 0.97])
			rope([s * wide * 0.257, Y + 0.44, L * 0.462], tack(t));
		rope([s * 0.12, Y - 0.69, L * 0.487], tack(0.405), 0.069);
	}
	for (const [i, [high, tip, foot]] of (
		[
			[0.56, 0.215, -0.137],
			[0.719, 0.494, 0.125],
			[0.817, 0.737, 0.411],
			[0.927, 0.98, 0.672],
		] as const
	).entries()) {
		const a = mast(2, high),
			b = tack(tip);
		rope(a, b, 0.045);
		if (set || (!furled && i === 1))
			triangle(
				sheets,
				add(tack(foot), [0, 0.918, 0]),
				line(b, a, 0.035),
				line(a, b, 0.126),
				0.587,
				0.53,
			);
	}
	for (let j = 0; j < 3; j++) {
		const aft = j === 0,
			fore = j === 2;
		const P = (t: number) => mast(j, t);
		const foot = aft ? bridge.high + 0.31 : 0,
			base = aft ? roof : lower;
		const top = aft ? 0.59 : 0.422,
			r = aft ? 0.735 : 1;
		base.pipe(
			mastWood,
			P(foot / (P(1)[1] - Y)),
			P(top),
			0.542 * r,
			12,
			0.369 * r,
		);
		for (let k = 0; k < 5; k++) {
			const t = mix(aft ? 0.25 : 0.104, top - 0.021, k / 4);
			base.pipe(tar, P(t), P(t + 0.005), r * (0.588 - (0.153 * k) / 4), 10);
		}
		p.pipe(mastWood, P(top), P(0.779), 0.36 * r, 10, 0.234 * r);
		p.pipe(mastWood, P(0.779), P(1), 0.241 * r, 9, 0.087);
		p.pipe(brass, P(0.995), P(1.003), 0.195, 9);
		p.box(teak, P(top), [2.48 * r, 0.124, 1.58 * r]);
		for (const t of [top + 0.036, 0.742, 0.876])
			p.box(tar, P(t), [t === 0.742 ? 1.42 : 0.55, 0.142, 0.438]);
		if (j > 0) {
			rope(P(0.959), mast(j - 1, j === 2 ? 0.883 : 0.962));
			rope(P(0.745), mast(j - 1, j === 2 ? 0.376 : 0.632), 0.043);
			rope(P(0.412), mast(j - 1, j === 2 ? 0.139 : 0.312), 0.061);
		}
		for (const s of both) {
			const footAt = (t: number): V => [
				s * (aft ? bridge.half : wide / 2 + 0.12),
				Y + (aft ? foot + 0.16 : 1.14),
				P(0)[2] + L * (0.012 - 0.087 * t) * r,
			];
			const headAt = (t: number): V =>
				add(P(top), [s * 1.12 * r, 0.068, (0.41 - t) * r]);
			base.pipe(teak, footAt(0), footAt(1), 0.16, 5);
			for (let k = 0; k <= 5; k++) {
				const a = footAt(k / 5),
					b = headAt(k / 5);
				rope(a, b, 0.046);
				base.pipe(
					tar,
					add(a, [-s * 0.147, -0.53, 0]),
					add(a, [0, 0.17, 0]),
					0.09,
					5,
				);
				p.pipe(hemp, line(a, b, 0.019), line(a, b, 0.041), 0.148, 7);
				if (k % 2 === 0) rope(b, P(0.771), 0.032);
			}
			for (let k = 1; k < 23; k++) {
				const t = k / 23;
				rope(
					line(footAt(0), headAt(0), t),
					line(footAt(1), headAt(1), t),
					0.026,
				);
			}
			const pin = add(footAt(1), [
				-s * 0.15,
				-0.14,
				-L * (j === 1 ? 0.013 : 0.049) * r,
			]);
			base.pipe(teak, add(pin, [0, -0.21, 0]), add(pin, [0, 0.12, 0]), 0.16);
			rope(pin, P(0.89), 0.043);
			rope(headAt(0), P(0.953), 0.034);
		}
		if (aft) continue;
		let previous: (u: number) => V = (u) => [
			(u - 0.5) * wide * 0.92,
			Y + 1.09,
			P(0)[2] - L * 0.096,
		];
		for (let k = 0; k < sails.tiers[j]!; k++) {
			const high = [0.357, 0.633, 0.828, 0.946][k]! - (fore ? 0.029 : 0);
			const low =
				(k === 0 ? (fore ? 0.078 : 0.128) : [0, 0.359, 0.642, 0.837][k]!) -
				(fore && k ? 0.029 : 0);
			const breadth = L * [0.492, 0.375, 0.263, 0.208][k]! * (fore ? 0.948 : 1);
			const angle = 0.614 - 0.038 * k,
				sin = Math.sin(angle),
				cos = Math.cos(angle);
			const at = (u: number, f: number, fill = 0): V => {
				const d = (u - 0.5) * breadth;
				return add(P(f), [
					cos * d + sin * fill,
					0.029 * d,
					0.268 - sin * d + cos * fill,
				]);
			};
			const yard = (u: number) => at(u, high);
			for (const u of [0, 1]) {
				p.pipe(
					teak,
					yard(0.5),
					yard(u),
					0.266 - k * 0.037,
					9,
					0.122 - k * 0.017,
				);
				rope(yard(u), P(high + (1 - high) * 0.48), 0.034);
				rope(yard(u), mast(j - 1, (fore ? 0.96 : 0.86) * high), 0.027, hemp);
			}
			if (furled || (!set && k !== 1)) {
				for (let i = 0; i < 16; i++) {
					const turn = (t: number) =>
						add(yard(0.054 + 0.892 * t), [
							0,
							-0.156 - 0.093 * Math.sin(Math.PI * t),
							0.052,
						]);
					const a = turn(i / 16),
						b = turn((i + 1) / 16);
					sheets.pipe(
						cotton,
						a,
						b,
						(0.286 - 0.037 * k) * (1 + 0.24 * Math.sin(i * 2)),
						7,
					);
					if (i % 2)
						sheets.pipe(hemp, a, line(a, b, 0.09), 0.363 - k * 0.042, 7);
				}
			} else {
				const drop = (high - low) * (set ? 1 : 0.658);
				const sail = (u: number, v: number): V => {
					const arch = Math.sin(Math.PI * u),
						belly = Math.sin(Math.PI * v);
					const width = mix(k === 0 ? 1.035 : 1.183, 0.891, v) - 0.089 * belly;
					const fullness =
						(0.198 * belly + 0.106 * (1 - v)) * arch +
						0.074 * belly +
						0.0033 * Math.sin(u * Math.PI * 28) * belly;
					return at(
						0.5 + (u - 0.5) * width,
						high - drop * (1 - v) * (1 - 0.106 * arch * (1 - v)),
						H * drop * fullness,
					);
				};
				cloth(
					sheets,
					sail,
					14 - k * 2,
					k % 2 ? cotton : [0.853, 0.742, 0.552],
					0.52,
				);
				for (const u of [0, 1]) {
					rope(sail(u, 0), previous(u), 0.041);
					rope(yard(u), sail(u, 0), 0.026, hemp);
				}
				if (k === 1)
					for (let i = 1; i < 16; i++) {
						const a = sail(i / 16, 0.67);
						sheets.pipe(hemp, a, add(a, [0, -0.23, 0.074]), 0.028, 4);
					}
			}
			previous = yard;
		}
		// Short gaffs and trysails between the masts.
		const peak = add(P(0.329), [0.28, -0.81, -L * (fore ? 0.182 : 0.139)]);
		p.pipe(mastWood, P(0.329), peak, 0.138, 8);
		rope(P(0.409), peak);
		if (set)
			cloth(
				sheets,
				(u, v) =>
					line(
						line(P(0.165), add(peak, [0.53, -2.54, 0.41]), u),
						line(P(0.321), peak, u),
						v,
					),
				7,
				bone,
				0.48,
			);
	}
	const throat = mast(0, 0.497),
		heel = mast(0, 0.241);
	const peak = add(throat, [0.541, H * 0.122, -L * 0.128]),
		boom = add(heel, [0.884, 0.426, -L * 0.201]);
	p.pipe(mastWood, throat, peak, 0.173, 8, 0.115);
	p.pipe(mastWood, heel, boom, 0.214, 9, 0.137);
	rope(boom, mast(0, 0.87));
	rope(peak, mast(0, 0.94));
	rope(peak, boom, 0.031, hemp);
	if (!furled) {
		cloth(
			sheets,
			(u, v) =>
				add(
					line(line(heel, boom, u * 0.944), line(throat, peak, u * 0.944), v),
					[0.73 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0, 0],
				),
			8,
			cotton,
			0.57,
		);
		if (set) triangle(sheets, throat, peak, mast(0, 0.908), 0.33, 0.53);
	}
	// Commissioning pennant and ensign remain visible when all canvas is stowed.
	for (const small of [true, false]) {
		const flag = (u: number, v: number): V =>
			add(small ? mast(1, 0.992) : peak, [
				0.294 * Math.sin(u * 7),
				0.145 * Math.sin(9 * u) -
					0.31 * u -
					v * (small ? 0.236 * (1 - u * 0.91) : 0.966),
				-L * (small ? 0.138 : 0.077) * u,
			]);
		const n = small ? 16 : 34,
			m = small ? 2 : 18;
		for (let i = 0; i < n; i++)
			for (let k = 0; k < m; k++) {
				const dx = Math.abs(8 - i),
					dy = Math.abs(4 - k);
				const c = small
					? i > 3
						? bone
						: red
					: i >= 17 || k >= 9 || dx <= 1 || dy === 0
						? red
						: dx === 2 || dy === 1 || Math.abs(dx - 2 * dy) < 2
							? bone
							: ([0.036, 0.066, 0.133] as V);
				sheets.panel(
					c,
					flag(i / n, k / m),
					flag((i + 1) / n, k / m),
					flag((i + 1) / n, (k + 1) / m),
					flag(i / n, (k + 1) / m),
				);
			}
	}
}
