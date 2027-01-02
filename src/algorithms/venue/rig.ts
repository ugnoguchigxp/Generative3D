/** The lamps over the stage and what the sound comes out of; and what light there is, for whoever draws it. */
import { clamp, type V } from "../vector";
import { dark, lit, type Palette } from "./looks";
import type { VenuePlan } from "./plan";
import { speaker } from "./gear";
import type { Hung } from "./walls";
import { type Of, type Where, type Writer } from "./writer";

/** A light: where it hangs, what it falls on (a lamp that shines all round has none), its colour, its strength in candela, half its breadth in radians. */
export type Lamp = {
	of: "stage" | "room" | "way";
	at: V;
	to?: V;
	colour: readonly [number, number, number];
	strength: number;
	spread: number;
};
const warm = [1, 0.86, 0.68] as const;
const shades = [
	[0.95, 0.5, 0.42],
	[0.5, 0.62, 0.95],
	[1, 0.84, 0.62],
	[0.72, 0.5, 0.88],
	[0.45, 0.78, 0.78],
] as const;

/** A can on a bar, looking at a place. */
function can(
	out: Writer,
	at: V,
	to: V,
	big: number,
	tint: readonly [number, number, number],
) {
	const d = Math.hypot(to[0] - at[0], to[1] - at[1], to[2] - at[2]);
	const p = (l: number): V => [
		at[0] + ((to[0] - at[0]) / d) * l,
		at[1] + ((to[1] - at[1]) / d) * l,
		at[2] + ((to[2] - at[2]) / d) * l,
	];
	out.rod(p(-0.12 * big), p(0.2 * big), 0.1 * big, dark, 10);
	out.rod(p(0.2 * big), p(0.215 * big), 0.085 * big, ["glow", tint], 10);
	out.rod([at[0], at[1] + 0.22 * big, at[2]], at, 0.015, dark, 4, false);
}
/** A square bar of thin rods. */
export function truss(
	out: Writer,
	from: V,
	to: V,
	size: number,
	of: Of = ["metal", [0.6, 0.61, 0.62]],
	/** It hangs far overhead: rods of three sides, and half as many ties. */
	high = false,
) {
	const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
	const d: V = [(to[0] - from[0]) / long, 0, (to[2] - from[2]) / long];
	const p = (l: number, s: number, h: number): V => [
		from[0] + d[0] * l + d[2] * s,
		from[1] + h,
		from[2] + d[2] * l - d[0] * s,
	];
	const h = size / 2;
	const four = [
		[-h, -h],
		[h, -h],
		[h, h],
		[-h, h],
	] as const;
	for (const [s, y] of four)
		out.rod(p(0, s, y), p(long, s, y), 0.024, of, high ? 3 : 5, false);
	const n = Math.max(1, Math.round(long / (size * (high ? 2.4 : 1.4))));
	for (let i = 0; i < n; i++) {
		const [a, b] = [(i * long) / n, ((i + 1) * long) / n];
		for (let k = 0; k < 4; k++) {
			const [u, v] = [four[k]!, four[(k + 1) % 4]!];
			const [e, f] = i % 2 ? [u, v] : [v, u];
			out.rod(
				p(a, e[0], e[1]),
				p(b, f[0], f[1]),
				high ? 0.02 : 0.012,
				of,
				high ? 3 : 4,
				false,
			);
		}
	}
}

export function rig(
	out: Writer,
	plan: VenuePlan,
	hung: Hung,
	look: Palette,
): Lamp[] {
	const { asked, high, walls } = plan;
	const { stageHigh, stageWide, stageDeep, set, long, wide, frame, openHigh } =
		asked;
	const lamps: Lamp[] = [];
	const wing = stageWide / 2;
	const small = high < 6.5;
	const live = set === "band";
	const opening = frame === "proscenium";
	const middle = opening
		? plan.front - Math.min(4, stageDeep * 0.3)
		: -stageDeep * 0.5;

	if (asked.ceiling === "rig" && !opening) {
		// Bars over the stage and before it, or trusses where there is height for them.
		const y = small ? high - 0.32 : Math.min(high - 1.2, stageHigh + 7.5);
		const bars = [-stageDeep * 0.82, -stageDeep * 0.38, small ? 0.75 : 1.8];
		bars.forEach((z, k) => {
			const x = Math.min(
				wing + (small ? 0 : 0.6),
				walls.half(Math.max(z, 0.1)) - 0.2,
			);
			if (small) out.rod([-x, y + 0.2, z], [x, y + 0.2, z], 0.022, dark, 6);
			else {
				truss(out, [-x, y + 0.45, z], [x, y + 0.45, z], 0.36);
				for (const s of [-0.7, 0.7])
					out.rod([s * x, y + 0.6, z], [s * x, high, z], 0.01, dark, 4, false);
			}
			const n = clamp(Math.round((2 * x) / (small ? 0.85 : 1.25)), 3, 14);
			for (let i = 0; i < n; i++) {
				const px = -x + ((i + 0.5) * 2 * x) / n;
				const tint = live ? shades[(i + k * 2) % shades.length]! : warm;
				can(
					out,
					[px, y, z],
					[px * 0.55, stageHigh + 0.8, middle + (k === 2 ? 0.4 : 0.8)],
					small ? 0.85 : 1.6,
					tint,
				);
			}
		});
		for (const [i, x] of [-0.62, 0, 0.62].entries()) {
			const strength = (live ? 520 : 260) * (y - stageHigh) ** 2 * 0.62;
			lamps.push({
				of: "stage",
				at: [x * wing, y - 0.25, bars[0]! + 0.3],
				to: [x * wing * 0.4, stageHigh + 0.6, middle + 0.5],
				colour: live ? shades[i]! : warm,
				strength: strength * (live ? 2.6 : 1.2),
				spread: 0.85,
			});
			lamps.push({
				of: "stage",
				at: [x * wing, y - 0.25, bars[2]! + 0.1],
				to: [x * wing * 0.7, stageHigh + 0.8, middle],
				colour: warm,
				strength: strength * (live ? 0.75 : 1.1),
				spread: 0.62,
			});
		}
	} else {
		const y = opening ? stageHigh + openHigh + 1.6 : hung.y - 0.4;
		const z = opening ? Math.min(long * 0.3, 8) : stageDeep * 0.12;
		for (const x of [-0.6, 0, 0.6]) {
			const at: V = [x * wing, Math.min(y, high - 1), z];
			const to: V = [x * wing * 0.7, stageHigh + 0.8, middle];
			const d = Math.hypot(at[1] - to[1], at[2] - to[2]);
			lamps.push({
				of: "stage",
				at,
				to,
				colour: [1, 0.92, 0.8],
				strength: 75 * d * d * 0.7,
				spread: Math.min(0.8, Math.atan2(wing * 0.75, d) + 0.12),
			});
			if (opening)
				lamps.push({
					of: "stage",
					at: [x * wing, stageHigh + openHigh - 0.2, middle - 2.4],
					to: [x * wing, stageHigh, middle - 1.5],
					colour: [1, 0.88, 0.72],
					strength: 70 * openHigh ** 2 * 0.5,
					spread: 0.85,
				});
		}
		if (opening) {
			// The bridge that they shine from: a slot with lamps in it before the opening.
			const by = Math.min(y + 0.2, high - 0.7);
			const x = Math.min(wing, walls.half(z) - 0.6);
			out.rod([-x, by, z], [x, by, z], 0.05, dark, 6);
			for (let i = 0; i < 9; i++)
				can(
					out,
					[-x + ((i + 0.5) * 2 * x) / 9, by - 0.3, z],
					[0, stageHigh, middle],
					1.5,
					warm,
				);
			for (const s of [-0.8, 0.8])
				out.rod([s * x, by, z], [s * x, high, z], 0.02, dark, 4, false);
		}
	}

	// Sound: stacks on both sides of a band, hung columns of boxes in a high room, small ones for speech.
	if (live || opening) {
		const gap = walls.half(0.4) - wing;
		for (const s of [-1, 1]) {
			if (live && small) {
				const x = s * Math.min(wing - 0.4, wing + gap / 2);
				const on =
					gap > 0.8
						? { x: s * (wing + Math.min(gap / 2, 0.6)), y: 0, z: 0.75 }
						: { x, y: stageHigh, z: -0.1 };
				const where: Where = { at: [on.x, on.y, on.z], turn: -0.16 * s };
				// A broader room has more of them, one on the other.
				const k = clamp(wide / 9, 1, 1.3);
				let y = on.y;
				for (const top of wide > 11 ? [false, false, true] : [false, true]) {
					if (top)
						speaker(
							out,
							{ ...where, at: [on.x, y, on.z] },
							[0.46 * k, 0.74 * k, 0.42 * k],
							[
								[0.32, 0.16 * k],
								[0.78, 0.07 * k],
							],
						);
					else
						speaker(
							out,
							{ ...where, at: [on.x, y, on.z] },
							[0.62 * k, 0.7 * k, 0.6 * k],
							[[0.5, 0.23 * k]],
						);
					y += 0.7 * k;
				}
			} else {
				const x = s * Math.min(wing + 0.75, walls.half(1) - 0.7);
				const boxes = clamp(Math.round(high * 0.6), 4, 9);
				const top = Math.min(
					high - 1.1,
					stageHigh + (opening ? openHigh + 0.4 : 7.4),
				);
				const [w, h, d] = opening ? [0.5, 0.26, 0.35] : [0.95, 0.32, 0.5];
				const z = opening ? plan.front + 0.75 : 0.9;
				for (let k = 0; k < boxes; k++) {
					// It hangs in a bow: the lower ones look further down.
					const lean = 0.05 * k * k * 0.12;
					speaker(
						out,
						{ at: [x, top - (k + 1) * (h + 0.015), z - lean], turn: -0.12 * s },
						[w, h, d],
						[[0.5, h * 0.36]],
					);
				}
				out.rod([x, top, z - 0.2], [x, high, z - 0.2], 0.018, dark, 4, false);
				if (live)
					for (let k = 0; k < 3; k++)
						speaker(
							out,
							{ at: [s * (wing * 0.35 + k * 1.15), 0, 0.72], turn: 0 },
							[1.05, Math.min(0.62, stageHigh - 0.1), 0.65],
							[[0.5, 0.23]],
						);
			}
		}
		if (live && !small) {
			// The barrier that keeps the front of the crowd off the stage.
			const x = Math.min(wing + 1.6, walls.half(1.8) - 0.4);
			for (let a = -x; a < x - 0.5; a += 1.02) {
				out.rod(
					[a, 1.15, 1.75],
					[a + 1, 1.15, 1.75],
					0.025,
					["metal", [0.62, 0.63, 0.64]],
					6,
				);
				out.box(
					[a, 0.25, 1.73],
					[a + 1, 1.08, 1.75],
					["metal", [0.5, 0.51, 0.52]],
				);
				for (const e of [0.04, 0.96])
					out.rod(
						[a + e, 0.02, 1.05],
						[a + e, 1.1, 1.72],
						0.02,
						["metal", [0.5, 0.51, 0.52]],
						5,
						false,
					);
				out.box(
					[a, 0, 0.95],
					[a + 1, 0.02, 2.05],
					["metal", [0.45, 0.46, 0.47]],
					"d",
				);
			}
		}
	}

	// The room itself: some of its lamps stand for all of them.
	const some = hung.lamps.filter(([, z]) => z > -1);
	const each = Math.max(1, Math.ceil(some.length / 8));
	const area = wide * (long + (plan.front < -2 && !opening ? stageDeep : 0));
	const chosen = some.filter((_, i) => i % each === Math.floor(each / 2));
	for (const [x, z] of chosen.length ? chosen : some)
		lamps.push({
			of: "room",
			at: [x, hung.y - 0.35, z],
			colour:
				live || asked.finish === "black" ? [1, 0.82, 0.66] : [1, 0.93, 0.82],
			strength:
				((live
					? 42
					: asked.finish === "black" || asked.finish === "brick"
						? 90
						: 52) *
					area) /
				(chosen.length || 1) /
				(small ? 1.6 : 1),
			spread: Math.PI,
		});
	void look;
	void lit;
	return lamps;
}
