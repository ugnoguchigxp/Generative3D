/**
 * Procedural horn and antler Piece generators (deer antlers, goat horns, sheep ram horns).
 * All horns are 100% weighted to the `head` bone and scaled smoothly by `amount` (0..1)
 * so species blending passes cleanly through zero without abrupt pops.
 */
import type { SettledAnimal } from "./asked";
import { facing, type Piece } from "./piece";
import { BONE_INDEX } from "./rig";
import { smooth } from "./paint-math";
import { rngOf } from "./species";

type Vec3 = [number, number, number];

function add(a: Vec3, b: Vec3): Vec3 {
	return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function sub(a: Vec3, b: Vec3): Vec3 {
	return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function scale(a: Vec3, s: number): Vec3 {
	return [a[0] * s, a[1] * s, a[2] * s];
}
function cross(a: Vec3, b: Vec3): Vec3 {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0],
	];
}
function norm(a: Vec3): Vec3 {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
}

class TubeBuilder {
	pos: number[] = [];
	uv: number[] = [];
	idx: number[] = [];
	sides: number;
	constructor(sides = 7) {
		this.sides = sides;
	}
	addTube(points: Vec3[], radii: number[], ridgeAmp = 0, ridgeFreq = 14): void {
		const startV = this.pos.length / 3;
		const n = points.length;
		let axis: Vec3 = [1, 0, 0];
		for (let i = 0; i < n; i++) {
			const t = i / Math.max(1, n - 1);
			const prev = points[Math.max(0, i - 1)]!;
			const next = points[Math.min(n - 1, i + 1)]!;
			const dir = norm(sub(next, prev));
			// Parallel transport prevents a quarter turn where the horn goes vertical.
			const v = norm(cross(dir, axis));
			const u = norm(cross(v, dir));
			axis = u;
			const ridge = ridgeAmp
				? 1 +
					ridgeAmp *
						(1 - t * t) *
						Math.sin(t * Math.PI * ridgeFreq + 0.44 * Math.sin(17 * t))
				: 1;
			const r = Math.max(0.00012, radii[i]! * ridge);
			for (let k = 0; k < this.sides; k++) {
				const a = (2 * Math.PI * k) / this.sides;
				// A keratin horn has a rounded keel along its length.
				const keel =
					ridgeFreq >= 30
						? 1 + 0.067 * Math.cos(3 * a + 0.78 * t)
						: 1 + 0.047 * Math.sin(5 * a + 3 * t);
				const ca = Math.cos(a) * r * keel;
				const sa = Math.sin(a) * r * keel * (ridgeFreq >= 30 ? 1.13 : 1);
				this.pos.push(
					points[i]![0] + u[0] * ca + v[0] * sa,
					points[i]![1] + u[1] * ca + v[1] * sa,
					points[i]![2] + u[2] * ca + v[2] * sa,
				);
				this.uv.push(k / this.sides, t);
			}
		}
		for (let i = 0; i < n - 1; i++) {
			for (let k = 0; k < this.sides; k++) {
				const kn = (k + 1) % this.sides;
				const a = startV + i * this.sides + k;
				const b = startV + i * this.sides + kn;
				const c = startV + (i + 1) * this.sides + kn;
				const d = startV + (i + 1) * this.sides + k;
				this.idx.push(a, b, c, a, c, d);
			}
		}
		// Cap tip
		const tipIdx = this.pos.length / 3;
		const last = points[n - 1]!;
		this.pos.push(last[0], last[1], last[2]);
		this.uv.push(0.5, 1);
		const baseLast = startV + (n - 1) * this.sides;
		for (let k = 0; k < this.sides; k++) {
			const kn = (k + 1) % this.sides;
			this.idx.push(baseLast + k, baseLast + kn, tipIdx);
		}
	}

	build(name: string, colourA: string, colourB: string): Piece {
		const at = new Float32Array(this.pos);
		const index = new Uint32Array(this.idx);
		const normal = facing(at, index);
		const nV = at.length / 3;
		const of = new Uint8Array(nV * 4);
		const hold = new Uint8Array(nV * 4);
		const headBone = BONE_INDEX.head;
		for (let v = 0; v < nV; v++) {
			of[v * 4] = headBone;
			hold[v * 4] = 255;
		}
		return {
			name,
			at,
			normal,
			uv: new Float32Array(this.uv),
			index,
			of,
			hold,
			gradient: [colourA, colourB],
			art: {
				key: `horn:${name}:${colourA}:${colourB}`,
				width: 64,
				height: 64,
				draw: (ctx) => {
					const g = ctx.createLinearGradient(0, 64, 0, 0);
					g.addColorStop(0, colourA);
					g.addColorStop(1, colourB);
					ctx.fillStyle = g;
					ctx.fillRect(0, 0, 64, 64);
					if (name !== "antlers") {
						for (let i = 0; i < 64; i++) {
							ctx.fillStyle = i % 3 ? "#33231a" : "#ffeac9";
							ctx.globalAlpha = 0.085 + 0.065 * Math.cos(3.3 * i);
							ctx.fillRect(i, 0, 1, 64);
						}
						ctx.globalAlpha = 1;
					}
					const ran = rngOf(349);
					for (let i = 0; i < 370; i++) {
						const u = 64 * ran(),
							v = 64 * ran();
						ctx.fillStyle = i % 3 ? "#392515" : "#f8e3b9";
						ctx.globalAlpha = 0.041 + 0.174 * ran();
						if (name === "antlers") ctx.fillRect(u, v, 0.88, 2.2 + ran() * 11);
						else ctx.fillRect(u, v, 7 + ran() * 26, 0.72);
					}
					ctx.globalAlpha = 1;
				},
			},
		};
	}
}

export function buildHornsPiece(
	settled: SettledAnimal,
	restHead: Float32Array,
	restTail: Float32Array,
	shoulderHeight: number,
): Piece | null {
	const { kind, amount, tines } = settled.horns;
	if (kind === "none" || amount <= 0.02) return null;

	const hIdx = BONE_INDEX.head * 3;
	const earL = BONE_INDEX.ear_l_1 * 3;
	const earR = BONE_INDEX.ear_r_1 * 3;
	const headBase: Vec3 = [
		restHead[hIdx]!,
		restHead[hIdx + 1]!,
		restHead[hIdx + 2]!,
	];
	const headTip: Vec3 = [
		restTail[hIdx]!,
		restTail[hIdx + 1]!,
		restTail[hIdx + 2]!,
	];
	const hLen = Math.hypot(
		headTip[0] - headBase[0],
		headTip[1] - headBase[1],
		headTip[2] - headBase[2],
	);
	const growth =
		kind === "antler"
			? smooth(0.33, 0.972, settled.age)
			: Math.min(1, 0.04 + settled.age ** 1.35 * 1.05);
	const H = shoulderHeight * amount * growth;
	if (H < 0.02 * shoulderHeight) return null;
	const rand = rngOf(settled.seed * 193 + 7);
	const tb = new TubeBuilder(kind === "antler" ? 10 : 16);

	// Anchor roots slightly forward & inward of ear roots on top of the cranium
	const earMidY = (restHead[earL + 1]! + restHead[earR + 1]!) * 0.5;
	const earMidZ = (restHead[earL + 2]! + restHead[earR + 2]!) * 0.5;
	const halfSpan = Math.max(
		(kind === "sheep" ? 0.078 : 0.049) * H,
		Math.abs(restHead[earL]! - restHead[earR]!) * 0.34,
	);

	for (const sgn of [1, -1] as const) {
		const asym = 1 + (rand() - 0.5) * 0.06;
		const root: Vec3 = [
			sgn * halfSpan,
			earMidY -
				hLen * (kind === "antler" ? 0.052 : kind === "sheep" ? 0.04 : 0.072),
			earMidZ +
				hLen * (kind === "antler" ? 0.202 : kind === "sheep" ? 0.186 : 0.153),
		];

		// Sink a tapered collar into the skull below the visible root.
		function mainHorn(
			points: Vec3[],
			radii: number[],
			amplitude: number,
			ridges: number,
		) {
			points.unshift([
				0.62 * root[0],
				root[1] - 0.153 * hLen,
				root[2] - 0.073 * hLen,
			]);
			radii.unshift(radii[0]! * 0.501);
			tb.addTube(points, radii, amplitude, ridges);
		}
		if (kind === "antler") {
			// Sweep one continuous beam. The brow tine forks forward, the
			// intervening tines open inwards and a terminal fork turns back.
			const steps = 54;
			const beam: Vec3[] = [];
			const radii: number[] = [];
			const bend = (rand() - 0.5) * 0.058;
			for (let i = 0; i <= steps; i++) {
				const t = i / steps;
				const spread =
					0.133 * t +
					0.21 * smooth(0.156, 0.77, t) -
					0.075 * smooth(0.773, 1, t);
				beam.push(
					add(
						root,
						scale(
							[
								sgn * (spread * asym + bend * t * t),
								t * 0.617 + 0.048 * Math.sin(2 * Math.PI * t) * t,
								-0.279 * smooth(0.098, 0.923, t) + 0.112 * t ** 4,
							],
							H,
						),
					),
				);
				const burr = 0.009 * Math.exp(-(((t - 0.111) / 0.021) ** 2));
				radii.push(H * (0.0274 * (1 - 0.946 * t ** 1.53) + burr));
			}
			mainHorn(beam, radii, 0.058, 18);
			const count = Math.max(0, Math.min(5, Math.round(tines * growth)));
			for (let k = 0; k < count; k++) {
				const start =
					k === 0 ? 0.207 : 0.398 + (0.379 * (k - 1)) / Math.max(1, count - 2);
				const j = Math.round((start + 0.022 * (rand() - 0.5)) * steps);
				const reach =
					(k === 0 ? 0.161 : k === 1 ? 0.236 : 0.203 - 0.041 * (k - 2)) *
					(0.87 + 0.238 * rand());
				const branch: Vec3[] = [],
					rad: number[] = [];
				const a = beam[j]!;
				for (let m = 0; m <= 16; m++) {
					const v = m / 16;
					const out =
						k === 0
							? 0.091
							: k === 1
								? -0.39
								: k === 2
									? -0.367
									: k === 3
										? 0.484
										: -0.183;
					const forward =
						k === 0 ? 0.907 : k === 1 ? 0.619 : k === 2 ? 0.354 : -0.724;
					branch.push(
						add(
							a,
							scale(
								[
									sgn * (out * v + 0.084 * v * v),
									0.37 * v + 0.461 * v * v,
									forward * v * (1.19 - 0.42 * v),
								],
								H * reach,
							),
						),
					);
					rad.push(radii[j]! * (0.926 - 0.878 * v ** 1.17));
				}
				tb.addTube(branch, rad, 0.042, 9);
			}
		} else if (kind === "goat") {
			const steps = 76;
			const pts: Vec3[] = [];
			const rad: number[] = [];
			for (let i = 0; i <= steps; i++) {
				const t = i / steps;
				pts.push([
					root[0] + sgn * H * (0.133 * t + 0.061 * t ** 3),
					root[1] + H * (0.664 * t - 0.413 * t * t),
					root[2] - H * (0.277 * t * t + 0.089 * t),
				]);
				rad.push(H * (0.042 * (1 - 0.976 * t ** 1.155)));
			}
			mainHorn(pts, rad, 0.067, 36);
		} else {
			// Sheep: thick spiraling ram horns curving back, down, and forward beside ears
			const pts: Vec3[] = [];
			const rad: number[] = [];
			// The tip grows along an open arc above the ear before turning
			// forward. Scaling a complete spiral would thread it through the ear.
			const maturity = smooth(0.32, 0.75, H / shoulderHeight);
			const length = H * (1 + 0.759 * (1 - maturity));
			const steps = Math.round(48 + 60 * maturity);
			const rOrbit = length * 0.174;
			for (let i = 0; i <= steps; i++) {
				const fraction = i / steps;
				const t = fraction * (0.253 + 0.747 * maturity);
				const ang = t * Math.PI * 1.94;
				const radius = rOrbit * (1 - 0.287 * t);
				pts.push([
					root[0] +
						sgn *
							length *
							(0.184 * (1 - Math.exp(-6.7 * t)) +
								0.07 * t +
								0.018 * smooth(0.832, 1, t)),
					root[1] + radius * Math.sin(ang) - 0.142 * length * t * t,
					root[2] + radius * Math.cos(ang) - rOrbit + 0.118 * length * t,
				]);
				rad.push(
					Math.min(H, 0.805 * shoulderHeight) *
						(0.066 * (1 - 0.933 * fraction ** 2.48)),
				);
			}
			mainHorn(pts, rad, 0.056, 24 + 24 * maturity);
		}
	}

	return kind === "antler"
		? tb.build("antlers", "#624a35", "#d5bc93")
		: kind === "goat"
			? tb.build("goat_horns", "#413830", "#b29674")
			: tb.build("sheep_horns", "#70513c", "#ceb184");
}
