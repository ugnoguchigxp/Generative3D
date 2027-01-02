/** Sections in Method II. A face view, the areas seen from above, and their positions along the beam. */
import { mix, smooth, type V } from "../../algorithms/vector";
import { type Ink, ink } from "./ink";
import type { Of } from "./plan";
import { NIGHT, type Own, type Shown } from "./window";

const water: V = [0.36, 0.77, 0.82];
const clay: V = [0.92, 0.48, 0.38];
const brass: V = [0.94, 0.74, 0.37];
const white: V = [0.96, 0.94, 0.85];
const grey: V = [0.46, 0.54, 0.61];

/** Fraction down from the top. Lengths in diameters of the sphere. Areas in central sections of the sphere. */
export function sectionAt(depth: number) {
	const ball = Math.sqrt(depth * (1 - depth));
	const cone = depth;
	return { ball, cone, left: 2, right: 2 * depth };
}

function support(p: Ink, y: number) {
	p.poly(
		[
			[-0.105, y - 0.16],
			[0, y],
			[0.105, y - 0.16],
		],
		clay,
	);
	p.disc(0, y, 0.043, white);
	p.disc(0, y, 0.02, NIGHT);
}

function sizes(p: Ink, k: number, depth: number, cut: number) {
	const y = 0.48 * k;
	const d = mix(0.52, 0.345, k);
	const x = mix(1.15, 0.78, k);
	const base = y - d / 2;
	const radius = d / 2;
	p.disc(-x, y, radius, water, 1, 64);
	p.disc(-x - radius * 0.28, y + radius * 0.32, radius * 0.42, white, 0.25);
	p.poly(
		[
			[-d, base],
			[d, base],
			[0, y + radius],
		],
		clay,
	);
	p.poly(
		[
			[-d, base],
			[-d * 0.38, base],
			[0, y + radius],
		],
		white,
		0.16,
	);
	p.box(x, y, 2 * d, d, brass);
	p.box(x + d * 0.71, y, 0.58 * d, d, NIGHT, 0.18);
	p.box(x - d * 0.56, y, d * 0.3, d, white, 0.23);
	if (k < 1) {
		// A common baseline and two equal widths on the cylinder.
		p.box(0, base - 0.04, 3.45, 0.009, grey, 1 - k);
		for (const at of [-x - radius, -x + radius, x - d, x, x + d])
			p.box(at, base - 0.12, 0.012, 0.075, white, 1 - k);
		for (const at of [-x, x - radius, x + radius])
			p.box(at, base - 0.12, d - 0.035, 0.013, white, 1 - k);
	}
	const slice = y + d * (0.5 - depth);
	const w = 2 * (x + d + 0.08) * cut;
	p.box(w / 2 - (x + d + 0.08), slice, w, 0.042, NIGHT);
	p.box(w / 2 - (x + d + 0.08), slice, w, 0.014, white);
	if (cut < 1) return;
	const { ball, cone } = sectionAt(depth);
	for (const [at, r] of [
		[-x, ball],
		[0, cone],
		[x, 1],
	] as const) {
		for (const side of [-1, 1]) p.disc(at + side * d * r, slice, 0.019, white);
	}
}

const step = 0.54;
const level = -0.49;
const cy = -0.09;
function beam(p: Ink) {
	p.box(0, level, 2.84, 0.052, grey);
	for (const k of [-2, -1, 1, 2]) {
		p.disc(k * step, level, 0.04, brass);
		p.words(String(Math.abs(k)), k * step, level - 0.14, 0.085, white);
	}
	support(p, level);
}
function circles(
	p: Ink,
	depth: number,
	sectors: number,
	ghost: number,
	show = 1,
) {
	const { ball, cone, left, right } = sectionAt(depth);
	const l = -left * step,
		r = right * step;
	beam(p);
	const radius = 0.245;
	if (ghost > 0) {
		p.disc(step / 2, cy, radius, brass, 0.38 * ghost * show, 64);
		// Keep the bracket below the graduations and clear of the area strip.
		for (const mark of [0.5, 1.5])
			p.box(mark * step, level - 0.12, 0.014, 0.24, white, ghost);
		p.box(step, level - 0.24, step, 0.014, white, ghost);
		p.disc(step, level - 0.24, 0.032, brass, ghost);
		p.disc(step, level, 0.095, white, 0.5 * ghost);
	}
	for (const at of [l, r]) {
		p.box(at, level + 0.053, 0.025, 0.125, white, show);
		p.disc(at, level, 0.033, white, show);
	}
	p.disc(l - radius * cone - 0.025, cy, radius * ball, water, show, 60);
	p.disc(l + radius * ball + 0.025, cy, radius * cone, clay, show, 60);
	p.disc(r, cy, radius, brass, show, 64);
	if (sectors <= 0) return;
	p.box(r, cy, 2 * radius, 0.012, NIGHT, sectors);
	p.box(r, cy, 0.012, 2 * radius, NIGHT, sectors);
	// Each division on the area scale measures one small disc at the equator.
	const unit = 0.144;
	const area = (x: number, n: number, c: V) =>
		p.box(x + (unit * n) / 2, -0.385, unit * n, 0.06, c, sectors);
	const start = l - unit * right;
	area(start, 4 * ball * ball, water);
	area(start + unit * 4 * ball * ball, 4 * cone * cone, clay);
	area(r - 2 * unit, 4, brass);
	for (const i of [-1, 0, 1])
		p.box(r + i * unit, -0.385, 0.012, 0.065, NIGHT, sectors);
}

/** Pick out the two cuts of the same cylinder, then stack the pairs at their common centre. */
function pair(p: Ink, t: number, picked: number) {
	if (!picked) return;
	const turn = smooth(30.4, 31.3, t);
	const slide = smooth(32.2, 34.3, t);
	const whole = smooth(36.5, 38.5, t);
	for (const side of [-1, 1]) {
		const x = step * (1 + 0.5 * side * (1 - slide));
		const y = cy - side * 0.062 * turn;
		const cut = 0.48 - (side * 0.345) / 4;
		const trace = picked * (1 - turn);
		// Each end of the line reaches a different slice of the can.
		p.box(0.78, cut, 0.69, 0.028, NIGHT, trace);
		p.box(0.78, cut, 0.69, 0.014, white, trace);
		const edge = side < 0 ? 0.435 : 1.125;
		p.line([edge, cut], [x, 0.16], 0.009, white, trace);
		p.disc(edge, cut, 0.023, white, trace);
		const ry = mix(0.245, 0.044, turn);
		p.poly(
			Array.from({ length: 56 }, (_, i) => {
				const a = (Math.PI * i) / 28;
				return [x + 0.245 * Math.cos(a), y + ry * Math.sin(a)] as const;
			}),
			brass,
			picked * (1 - whole),
		);
	}
	if (whole > 0) {
		// A side view of the cylinder made up of pairs, one above and one below.
		for (let i = 0; i < 4; i++)
			for (const side of [-1, 1]) {
				p.box(step, cy + side * (i + 0.5) * 0.031, 0.49, 0.028, brass, whole);
			}
		p.box(
			step,
			(cy - 0.124 + level) / 2,
			0.014,
			cy - 0.124 - level,
			white,
			whole,
		);
	}
}

/** The two titles in the same manuscript. The pictures are visual clues, not facsimiles. */
function titles(p: Ink, t: number) {
	const reveal = smooth(0.25, 3.5, t);
	const other = smooth(7, 10, t);
	const x = -0.76 * other;
	p.box(x, 0, 1.3, 1.54, brass, 0.92);
	p.box(x, 0, 1.25, 1.49, white);
	for (let line = 0; line < 12; line++) {
		const y = 0.6 - 0.109 * line;
		for (let j = 0; j < 6; j++) {
			const length = 0.146 - 0.022 * ((line * 7 + j * 5) % 4);
			p.box(x + 0.18 * (j - 2.5), y, length, 0.022, NIGHT, 0.5 * (1 - reveal));
		}
	}
	for (let side = -1; side <= 1; side += 2) {
		p.box(x, 0.51 * side, 1, 0.012, clay, reveal);
		p.box(x, 0.56 * side, 0.82, 0.01, clay, reveal);
	}
	p.disc(x - 0.29, 0, 0.217, water, reveal, 52);
	p.disc(x - 0.34, 0.07, 0.09, white, 0.36 * reveal);
	p.box(x + 0.26, 0, 0.39, 0.42, brass, reveal);
	for (const y of [-0.21, 0.21]) {
		p.poly(
			Array.from(
				{ length: 36 },
				(_, i) =>
					[
						x + 0.26 + 0.195 * Math.cos((i * Math.PI) / 18),
						y + 0.066 * Math.sin((i * Math.PI) / 18),
					] as const,
			),
			brass,
			reveal,
		);
	}
	p.box(x + 0.35, 0, 0.07, 0.38, NIGHT, 0.14 * reveal);
	if (other === 0) return;
	const right = 0.76;
	p.box(right, 0, 1.3, 1.54, white, other);
	p.box(right, 0.48, 0.86, 0.02, clay, other);
	for (let j = 0; j < 3; j++)
		p.box(right, 0.34 - 0.09 * j, 0.78 - 0.065 * j, 0.018, grey, other);
	p.box(right, -0.12, 1.08, 0.036, NIGHT, other);
	p.poly(
		[
			[right - 0.1, -0.4],
			[right, -0.12],
			[right + 0.1, -0.4],
		],
		clay,
		other,
	);
	for (const [at, r] of [
		[right - 0.46, 0.064],
		[right + 0.23, 0.09],
	] as const) {
		p.box(at, -0.24, 0.013, 0.24, NIGHT, other);
		p.disc(at, -0.36, r, NIGHT, other);
	}
}

function thirds(p: Ink, t: number) {
	const across = smooth(0.15, 1.45, t);
	const lower = smooth(1.45, 2.48, t);
	const split = smooth(2.48, 3.4, t);
	const edge = 0.216;
	for (let n = 0; n < 3; n++) {
		const y = mix((1 - n) * 0.39, 0, lower);
		const x = mix(0, (n - 1) * 1.05, across);
		for (const side of [-1, 1]) {
			p.box(
				x + side * (edge + split * 0.018),
				y,
				edge * 2,
				0.35,
				brass,
				1 - n * 0.16,
			);
			p.box(
				x + side * (edge + split * 0.018),
				y + 0.127,
				edge * 2,
				0.025,
				white,
				0.45,
			);
		}
		p.box(x, y - 0.228, edge * 4 + 0.04, 0.012, white, split);
	}
}
function weights(p: Ink, t: number) {
	const slide = smooth(0.08, 1.85, t);
	const x = 1 + 3 * slide;
	const a = 0.14 * (1 - smooth(1.4, 2, t));
	const along = (k: number) => k * 0.36 * Math.cos(a);
	const high = (k: number) => 0.18 + k * 0.36 * Math.sin(a);
	p.line([along(-4.4), high(-4.4)], [along(4.4), high(4.4)], 0.06, grey);
	for (const i of [-4, -3, -2, -1, 1, 2, 3, 4]) {
		p.disc(along(i), high(i), 0.038, brass);
		p.words(String(Math.abs(i)), along(i), high(i) + 0.135, 0.084, white);
	}
	support(p, 0.18);
	for (const k of [-1, x]) {
		const count = k < 0 ? 4 : 1;
		p.box(along(k), high(k) - count * 0.095, 0.014, count * 0.19, white);
		for (let n = 1; n <= count; n++) {
			p.disc(along(k), high(k) - n * 0.19, 0.085, brass);
			p.disc(along(k), high(k) - n * 0.19, 0.052, clay);
		}
	}
	if (slide === 1) {
		p.disc(along(4), high(4) + 0.135, 0.103, water);
		p.words("4", along(4), high(4) + 0.135, 0.09, NIGHT);
	}
}

export function cutbalance(own: Own, does: Of<"cutbalance">): Shown {
	const p = ink(own, 4200);
	return {
		objects: [p.object],
		dispose: p.dispose,
		set(t) {
			p.clear();
			if (does === "undertext") titles(p, t);
			else if (does === "four-weights") weights(p, t);
			else if (does === "split-thirds") thirds(p, t);
			else if (does === "equator") {
				const reveal = smooth(2.5, 4.6, t);
				sizes(p, reveal, 0.5, smooth(0.25, 2.4, t));
				if (reveal === 1) circles(p, 0.5, smooth(10.85, 11.95, t), 0);
			} else {
				const up = smooth(0.4, 2.7, t);
				const down = smooth(10.8, 13.5, t);
				// Compare equal steps down the three shapes while the two area bars are visible.
				const back = smooth(19.5, 20.7, t);
				const middle = smooth(21.8, 23.3, t);
				const lower = smooth(24.7, 26.5, t);
				const depth =
					0.5 - 0.25 * up + 0.5 * (down - back) + 0.25 * (middle + lower);
				sizes(p, 1, depth, 1);
				const picked = smooth(28.3, 29.4, t);
				circles(p, depth, 1 - picked, down * (1 - back), 1 - picked);
				pair(p, t, picked);
				// Trace the two equal offsets back to the first division.
				const join = smooth(29.4, 34.3, t);
				if (join > 0) {
					for (const side of [-1, 1])
						p.disc(
							step * (1 + side * 0.5 * (1 - join)),
							level - 0.24,
							0.036,
							white,
						);
					p.glow(step, level, 0.19, brass, 0.76 * join);
				}
			}
			p.done();
		},
	};
}
