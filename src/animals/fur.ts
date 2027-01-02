/** Coat volume shares the skin. Only free-standing tufts need their own geometry. */
import type { SettledAnimal } from "./asked";
import type { MadeAnimal } from "./animal";
import { facing, type Piece } from "./piece";
import { BONE_INDEX, rotateBoneChain } from "./rig";
import { restPose } from "./support";
import { rngOf, smallAnimal, speciesOf } from "./species";

type Vec3 = [number, number, number];

function ramp(lo: number, hi: number, x: number) {
	const u = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
	return u * u * (3 - 2 * u);
}

/** Displace a welded corner only once. Rolling the tips back over the next
 * ring makes a continuous scalloped silhouette while retaining the rig. */
export function shapeCoat(a: MadeAnimal, same: Uint32Array) {
	const { settled: s, at, normal, anat, shoulderHeight: h } = a;
	const first = speciesOf(s.species);
	const second = s.mixWith ? speciesOf(s.mixWith) : first;
	const preset = s.mixAmount >= 0.5 ? second : first;
	const loft = { smooth: 0, double: 0.026, long: 0.018, curly: 0.079 };
	const { wool, ruff, kind } = s.coat;
	const bigCat = preset.name === "tiger" || preset.name === "lion";
	const mane =
		s.coat.mane * (preset.name === "lion" ? ramp(0.35, 0.94, s.age) : 1);
	// Long coats have the same underlying hide as short coats. Their
	// distinctive depth comes from the direction and length of the hair.
	const long = kind === "long";
	const hide = preset.coat.kind === "long" ? 0 : loft[preset.coat.kind];
	const extra = loft[kind] - (long ? 0 : hide);
	const brush =
		s.tail.bushiness -
		(first.tail.bushiness * (1 - s.mixAmount) +
			second.tail.bushiness * s.mixAmount);
	if (!long && !wool && !mane && !extra && !brush && !ruff) return;
	for (let v = 0; v < same.length; v++) {
		const i = v * 3,
			o = v * 5;
		if (same[v] !== v) {
			const from = same[v]! * 3;
			for (let k = 0; k < 3; k++) at[i + k] = at[from + k]!;
			continue;
		}
		const p = anat[o + 3]!,
			t = anat[o + 2]!,
			u = anat[o]!;
		if (p === 8) continue;
		const x = at[i]! / h,
			y = at[i + 1]! / h,
			z = at[i + 2]! / h;
		let amount = 0;
		const theta = anat[o + 1]!;
		if (long) {
			const density = 0.88 + 0.15 * ruff;
			if (p === 3) {
				// A fan, not a cylinder. The underside trails towards the
				// tip while the dorsal contour follows the tail bones.
				const fan = ramp(0.035, 0.38, t) * ramp(1.016, 0.43, t);
				const fringe = ramp(0.92, 3.18, theta);
				const silk =
					Math.sin(32 * t + theta * 1.65) + 0.36 * Math.sin(58 * t + theta * 2);
				const plume = s.tail.kind === "bushy";
				const length =
					(plume ? 0.064 + 0.086 * s.tail.bushiness : 0.041) * fan * fringe;
				const hang = Math.min(
					length * (1 + 0.088 * silk),
					Math.max(0, y * 0.45),
				);
				at[i + 1]! -= h * hang;
				at[i + 2]! -= h * (0.58 * hang + 0.133 * t * t * s.tail.bushiness);
				amount += fan * ((plume ? 0.007 : 0.044) + 0.005 * silk);
			} else if (p < 2) {
				const bib = ramp(0.58, 0.746, u) * ramp(0.87, 0.796, u);
				const apron = ramp(0.08, 0.29, u) * ramp(0.68, 0.5, u);
				const locks =
					0.011 * Math.cos(17 * theta - 21 * u) +
					0.007 * Math.sin(27 * theta + 51 * u);
				const chest = bib * ramp(1.24, 2.86, theta);
				const skirt = apron * ramp(1.14, 2.95, theta);
				at[i + 1]! -=
					h *
					density *
					(chest * (0.046 + locks) +
						skirt * (0.06 + 0.012 * Math.cos(u * 74 + theta)));
				at[i + 2]! += h * density * (chest * (0.042 + locks) - skirt * 0.045);
				at[i]! +=
					h *
					density *
					bib *
					ramp(0.5, 1.54, theta) *
					Math.sign(x) *
					Math.sin(theta) *
					(0.013 + 0.67 * locks);
			}
		}
		if (p === 3) {
			const plume = ramp(0.08, 0.42, t) * ramp(1, 0.87, t);
			const nap = Math.cos(9 * anat[o + 1]! + t * 3.5);
			amount +=
				brush * 0.034 * ramp(0.01, 0.28, t) * ramp(1.01, 0.82, t) +
				s.tail.bushiness * plume * (0.015 + 0.008 * nap);
		} else {
			const torso =
				p < 2 ? ramp(0.884, 0.753, u) : p >= 4 ? ramp(0.37, 0.03, t) : 0;
			const crown =
				p === 1 && s.family === "carnivore"
					? ramp(0.79, 0.87, u) *
						ramp(0.94, 0.89, u) *
						ramp(1.1, 0.58, anat[o + 1]!)
					: 0;
			const curls =
				Math.sin(28 * z + 1.6 * Math.sin(25 * y)) *
				Math.cos(21 * x - 16 * y + 1.9 * Math.sin(z * 19));
			const coat =
				wool *
				(preset.name === "sheep"
					? 0.052 + 0.008 * curls
					: 0.093 + 0.024 * curls + 0.01 * Math.cos(36 * z + 29 * y - 23 * x));
			amount = torso * (coat + extra) + crown * wool * 0.087;
			if (p >= 4 || (p === 0 && y < 0.78)) {
				const fade = ramp(0.76, 0.49, y);
				const radius = Math.hypot(x, y - 0.78) + 0.01;
				at[i]! += (h * fade * amount * x) / radius;
				at[i + 1]! += (h * fade * amount * (y - 0.78)) / radius;
				amount *= 1 - fade;
			}
			if (p < 2) {
				const collar = ramp(0.49, 0.73, u) * ramp(0.881, 0.805, u);
				const angle = Math.atan2(x, y - 0.9);
				// Lay the ruff down and back from the jaw. Keep it off the
				// shoulder socket, even where the atlas changes islands.
				const flank = ramp(0.46, 1.49, theta);
				const bib = ramp(1.47, 2.93, theta);
				const crownWeight = ramp(0.694, 0.745, u) * ramp(0.855, 0.82, u);
				const course = u + 0.012 * bib + 0.003 * Math.cos(theta * 11);
				const wave = Math.cos((course - 0.748) * Math.PI * 34);
				const layers =
					crownWeight * (0.04 + 0.048 * flank + 0.025 * bib + 0.019 * wave);
				const cheek =
					ramp(0.835, 0.88, u) *
					ramp(0.919, 0.887, u) *
					ramp(1.03, 1.53, theta) *
					ramp(2.62, 1.99, theta);
				const loft =
					ruff *
					(bigCat ? 0.12 : 1) *
					(long ? ramp(0.87, 0.807, u) * 0.68 : 1) *
					(layers + cheek * (0.051 + 0.016 * Math.cos((theta - 1.63) * 13)));
				at[i]! += h * loft * Math.sin(theta) * Math.sign(x);
				at[i + 1]! -= h * loft * (0.18 + 0.51 * flank);
				at[i + 2]! += h * loft * (0.95 * bib - 0.19);
				amount +=
					collar *
					mane *
					(bigCat
						? 0.084 + 0.007 * Math.cos(8 * angle)
						: 0.205 +
							0.034 * Math.cos(10 * angle + 5 * z) +
							0.026 * Math.sin(28 * z - 3 * angle));
				at[i + 2]! -= h * collar * mane * (bigCat ? 0.009 : 0.057);
			}
			if (p >= 4 && s.family === "carnivore") {
				amount += wool * 0.039 * ramp(0.39, 0.53, t) * ramp(0.73, 0.62, t);
			}
		}
		for (let k = 0; k < 3; k++) at[i + k]! += h * amount * normal[i + k]!;
	}
}

/** The dense undercoat defines the silhouette even at a distance. Apply
 * it after the skull projection, before seating the eyes and whiskers. */
export function loftCatCoat(a: MadeAnimal, same: Uint32Array) {
	const { at, anat, rest, shoulderHeight: h, settled: s } = a;
	const { kind, ruff } = s.coat;
	const depth = kind === "long" ? 1.6 : kind === "double" ? 1.35 : 1;
	const normals = facing(at, a.skin, same);
	const head = BONE_INDEX.head * 3;
	for (let i = 0; i < same.length; i++) {
		const j = i * 3,
			k = i * 5;
		if (i !== same[i]) {
			for (let c = 0; c < 3; c++) at[j + c] = at[same[i]! * 3 + c]!;
			continue;
		}
		const part = anat[k + 3]!;
		if (part > 1) continue;
		const u = anat[k]!,
			theta = anat[k + 1]!;
		const x = Math.abs(at[j]!) / h,
			y = (at[j + 1]! - rest.tail[head + 1]!) / h,
			z = (at[j + 2]! - rest.tail[head + 2]!) / h;
		const face = ramp(0.819, 0.875, u);
		const bib = ramp(0.63, 0.79, u) * ramp(0.8, 2.43, theta);
		// Double and long coats already have volume on the trunk.
		const body =
			(kind === "smooth" ? 0.009 : 0) * ramp(0.49, 0.79, at[j + 1]! / h) +
			bib * (0.015 + 0.012 * ruff);
		const crown = ramp(0.146, 0.25, y);
		const chin = ramp(-0.064, -0.117, y);
		const cheek =
			ramp(0.145, 0.223, x) * ramp(0.207, 0.094, y) * ramp(-0.112, -0.015, y);
		const back = ramp(-0.105, -0.237, z);
		const curl =
			Math.sin(92 * y + 24 * z + Math.sin(66 * x)) +
			0.45 * Math.sin(154 * y - 37 * z);
		const fullness =
			depth *
			(0.006 * back +
				0.006 * crown +
				0.006 * chin * ramp(-0.06, -0.131, z) +
				(0.016 + 0.011 * ruff + 0.0018 * curl) * cheek);
		const lift = h * (body * (1 - face) + fullness * face);
		for (let c = 0; c < 3; c++) at[j + c]! += lift * normals[j + c]!;
		// Sweep the free ends out and back at the jaw, down at the throat.
		at[j + 1]! -= lift * (0.206 * cheek + 0.26 * bib * ramp(0.94, 0.87, u));
		at[j + 2]! -= lift * 0.31 * cheek;
	}
}

/** The joint relaxation would erase the narrow fringe at the elbow.
 * Apply it afterwards and fade it out before reaching the pads. */
export function featherLegs(a: MadeAnimal, same: Uint32Array) {
	const { at, anat, shoulderHeight: h, settled: s } = a;
	if (s.coat.kind !== "long") return;
	const density = 0.59 + 0.52 * s.coat.ruff;
	for (let v = 0; v < same.length; v++) {
		const i = 3 * v,
			k = v * 5;
		if (same[v] !== v) {
			const j = same[v]! * 3;
			for (let n = 0; n < 3; n++) at[i + n] = at[j + n]!;
			continue;
		}
		const part = anat[k + 3]!;
		if (part < 4 || part > 7) continue;
		const t = anat[k + 2]!,
			theta = anat[k + 1]!;
		const rear = ramp(1.94, 0.03, theta);
		const fringe =
			part >= 6
				? 0.111 * ramp(0.03, 0.21, t) * ramp(0.571, 0.27, t)
				: 0.072 * ramp(0.155, 0.38, t) * ramp(0.703, 0.46, t);
		const length = h * density * rear * fringe;
		at[i + 2]! -= (1 + 0.105 * Math.sin(56 * t + theta)) * length;
		at[i + 1]! -= length * 0.52;
		at[i]! += length * 0.25 * Math.sin(theta) * Math.sign(at[i]!);
	}
}

/** A lock of fleece is planted in the skin. Two lobed rings curl
 * around its growth axis, then close over the centre of the lock. */
function fleeceLock(
	pos: number[],
	uv: number[],
	idx: number[],
	of: number[],
	hold: number[],
	centre: Vec3,
	normal: Vec3,
	size: number,
	bind: readonly number[],
	random: () => number,
) {
	const start = pos.length / 3;
	const [nx, ny, nz] = normal;
	const horizontal = Math.hypot(nx, nz);
	const sx = horizontal > 0.001 ? nz / horizontal : 1,
		sz = horizontal > 0.001 ? -nx / horizontal : 0;
	const count = 7,
		phase = 6.28 * random();
	const fullness = 0.484 + 0.661 * random();
	const curl = 0.273 + 0.275 * random();
	// Light catches the tips on the back. Keep a deeper half-tone
	// below the belly and break the repetition between adjacent locks.
	const tone = 0.728 + ny * 0.135 + 0.132 * random();
	function point(x: number, y: number, z: number, u: number, v: number) {
		pos.push(
			centre[0] + size * (x * sx + y * ny * sz + z * nx),
			centre[1] + size * (y * (nz * sx - nx * sz) + z * ny),
			centre[2] + size * (x * sz - y * ny * sx + z * nz),
		);
		uv.push(u, v * tone);
		of.push(bind[0]!, bind[1]!, bind[2]!, bind[3]!);
		hold.push(bind[4]!, bind[5]!, bind[6]!, bind[7]!);
	}
	for (let k = 0; k < 2; k++)
		for (let j = 0; j < count; j++) {
			const a = (j * 2 * Math.PI) / count + phase + k * curl;
			const r =
				(k ? 0.686 : 1) *
				(1 + 0.102 * Math.sin(3 * a + phase) + 0.137 * (random() - 0.5));
			point(
				Math.cos(a) * r + 0.134 * k * Math.cos(phase),
				Math.sin(a) * r * 0.917 - 0.139 * k,
				k ? fullness * (0.219 + 0.134 * random()) : -0.264,
				0.5 + 0.425 * Math.cos(a),
				k ? 0.666 + 0.144 * random() : 0.11,
			);
		}
	point(0.15 * Math.sin(phase), -0.204, 0.432 * fullness, 0.5, 1);
	for (let j = 0; j < count; j++) {
		const a = start + j,
			b = start + ((j + 1) % count);
		idx.push(
			a,
			b,
			b + count,
			a,
			b + count,
			a + count,
			a + count,
			b + count,
			start + 2 * count,
		);
	}
}

function addLockTuft(
	pos: number[],
	uv: number[],
	idx: number[],
	of: number[],
	hold: number[],
	root: Vec3,
	dir: Vec3,
	len: number,
	width: number,
	droop: number,
	weights: readonly number[],
	sweep = 0,
) {
	const start = pos.length / 3;
	const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
	const d: Vec3 = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
	const ref: Vec3 = Math.abs(d[1]) < 0.85 ? [0, 1, 0] : [0, 0, 1];
	const sx = d[1] * ref[2] - d[2] * ref[1];
	const sy = d[2] * ref[0] - d[0] * ref[2];
	const sz = d[0] * ref[1] - d[1] * ref[0];
	const sl = Math.hypot(sx, sy, sz) || 1;
	const side: Vec3 = [sx / sl, sy / sl, sz / sl];
	const nx = side[1] * d[2] - side[2] * d[1];
	const ny = side[2] * d[0] - side[0] * d[2];
	const nz = side[0] * d[1] - side[1] * d[0];
	const steps = 4;
	const bow = Math.sin(root[0] * 321 + root[2] * 91);
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const w = width * (1 - 0.983 * t) * (0.84 + 0.85 * Math.sin(t * Math.PI));
		const h = w * 0.65;
		const cx = root[0] + d[0] * len * t;
		const cy = root[1] + d[1] * len * t - droop * len * t * t;
		const cz = root[2] + len * (d[2] * t + sweep * Math.sin(Math.PI * t));
		for (let k = 0; k < 4; k++) {
			const ang = (k * Math.PI) / 2;
			const cs = Math.cos(ang) * w + 0.098 * len * bow * Math.sin(t * Math.PI);
			const sn = Math.sin(ang) * h;
			pos.push(
				cx + side[0] * cs + nx * sn,
				cy + side[1] * cs + ny * sn,
				cz + side[2] * cs + nz * sn,
			);
			uv.push(k / 4, t);
			of.push(weights[0]!, weights[1]!, weights[2]!, weights[3]!);
			hold.push(weights[4]!, weights[5]!, weights[6]!, weights[7]!);
		}
	}
	for (let i = 0; i < steps; i++) {
		for (let k = 0; k < 4; k++) {
			const kn = (k + 1) % 4;
			const a = start + i * 4 + k;
			const b = start + i * 4 + kn;
			const c = start + (i + 1) * 4 + kn;
			const dIdx = start + (i + 1) * 4 + k;
			idx.push(a, c, b, a, dIdx, c);
		}
	}
}

function makeSolidPiece(
	name: string,
	pos: number[],
	uv: number[],
	idx: number[],
	of: number[],
	hold: number[],
	colourTop: string,
	colourBot: string,
	thin = false,
	shadowless = false,
	outlineScale?: number,
): Piece | null {
	if (idx.length === 0) return null;
	const at = new Float32Array(pos);
	const index = new Uint32Array(idx);
	const normal = facing(at, index);
	return {
		name,
		at,
		normal,
		uv: new Float32Array(uv),
		index,
		of: new Uint8Array(of),
		hold: new Uint8Array(hold),
		thin,
		shadowless,
		outlineScale,
		gradient: [colourTop, colourBot],
		art: {
			key: `fur:${name}:${colourTop}:${colourBot}`,
			width: 64,
			height: 64,
			draw: (ctx) => {
				const rootsAtBottom = thin || name === "fleece";
				const g = ctx.createLinearGradient(
					0,
					rootsAtBottom ? 64 : 0,
					0,
					rootsAtBottom ? 0 : 64,
				);
				g.addColorStop(0, colourTop);
				g.addColorStop(1, colourBot);
				ctx.fillStyle = g;
				ctx.fillRect(0, 0, 64, 64);
				if (name === "fleece") {
					const warmth = ctx.createLinearGradient(0, 0, 0, 64);
					warmth.addColorStop(0, "rgba(255,248,227,0.58)");
					warmth.addColorStop(0.36, "rgba(254,243,217,0.19)");
					warmth.addColorStop(1, "rgba(100,72,54,0.21)");
					ctx.fillStyle = warmth;
					ctx.fillRect(0, 0, 64, 64);
					// Curling fibres interrupt the edge between overlapping locks.
					const random = rngOf(913);
					for (let i = 0; i < 980; i++) {
						const x = random() * 64,
							y = random() * 64;
						ctx.globalAlpha = 0.09 + 0.24 * random();
						ctx.strokeStyle = i % 3 ? "#fffaed" : "#85694f";
						ctx.lineWidth = 0.5 + random() * 0.91;
						const start = random() * 2 * Math.PI;
						ctx.beginPath();
						ctx.arc(x, y, 0.61 + 3.1 * random(), start, start + 3.7);
						ctx.stroke();
					}
					ctx.globalAlpha = 1;
				} else if (thin) {
					// Continue the brushed texture to the silhouette.
					for (let i = 0; i < 30; i++) {
						ctx.strokeStyle = i % 3 ? colourBot : colourTop;
						ctx.globalAlpha = 0.13 + 0.09 * Math.sin(i * 3.8);
						ctx.lineWidth = 1.45;
						ctx.beginPath();
						ctx.moveTo(i * 2.2, 64);
						ctx.quadraticCurveTo(i * 2.2 - 6, 30, i * 2.2 + 1, 0);
						ctx.stroke();
					}
					ctx.globalAlpha = 1;
				}
			},
		},
	};
}

function floorFitter(
	a: MadeAnimal,
	pos: number[],
	of: ArrayLike<number> = a.of,
	hold: ArrayLike<number> = a.hold,
) {
	const h = a.shoulderHeight;
	// Project only the exposed tips onto the floor in each resting
	// pose. Transform the floor plane into the lock’s rest space with
	// its own skin weights, so GLB playback uses the same fitted fringe.
	const floors = (["sit", "lie"] as const).map((pose) => {
		const frame = restPose(a.rest, a.family, h, pose);
		return {
			m: rotateBoneChain(a.rest, frame.rotations).matrices,
			height: frame.rootOffsetY,
		};
	});
	function fitTips(root: number, start: number) {
		for (const { m, height } of floors) {
			let x = 0,
				y = 0,
				z = 0,
				d = height - 0.004 * h;
			for (let k = root * 4; k < root * 4 + 4; k++) {
				const j = of[k]! * 12 + 4,
					w = hold[k]! / 255;
				x += w * m[j]!;
				y += w * m[j + 1]!;
				z += w * m[j + 2]!;
				d += w * m[j + 3]!;
			}
			const sq = Math.max(0.25, x * x + y * y + z * z);
			for (let i = start * 3; i < pos.length; i += 3) {
				const penetration =
					-(pos[i]! * x + pos[i + 1]! * y + pos[i + 2]! * z + d) / sq;
				if (penetration > 0) {
					pos[i]! += penetration * x;
					pos[i + 1]! += penetration * y;
					pos[i + 2]! += penetration * z;
				}
			}
		}
	}
	return fitTips;
}

/** Short curved strips overlap the continuous undercoat. Locate the
 * root on the finished skin by station and meridian, and inherit its
 * four bone weights so the fringe follows even a mixed or resized dog. */
function feathering(a: MadeAnimal) {
	const { at, anat, shoulderHeight: h, settled: s } = a;
	const pos: number[] = [],
		uv: number[] = [],
		idx: number[] = [];
	const of: number[] = [],
		hold: number[] = [];
	const rng = rngOf(s.seed + 711);
	const cross = (a: Vec3, b: Vec3): Vec3 => [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0],
	];
	const unit = (v: Vec3): Vec3 => {
		const l = Math.hypot(...v);
		return [v[0] / l, v[1] / l, v[2] / l];
	};
	const fitTips = floorFitter(a, pos);
	function lock(
		part: number,
		side: number,
		station: number,
		angle: number,
		dir: Vec3,
		width: number,
		lift: number,
	) {
		let best = Infinity,
			root = -1;
		for (let i = 0; i < at.length / 3; i++) {
			const k = 5 * i;
			if (anat[k + 3] !== part || side * at[3 * i]! <= 0) continue;
			const gap =
				(anat[k + (part < 2 ? 0 : 2)]! - station) * (part < 2 ? 46 : 13);
			const d = gap ** 2 + (anat[k + 1]! - angle) ** 2;
			if (d < best) {
				root = i;
				best = d;
			}
		}
		if (root < 0) return;
		const outward: Vec3 =
			part < 2 ? [side * Math.sin(angle), 0, -Math.cos(angle)] : [side, 0, 0];
		const across = unit(cross(dir, outward));
		const ridge = unit(cross(across, dir));
		const start = pos.length / 3;
		const length = h * (0.87 + 0.25 * rng());
		const flick = rng() - 0.5;
		const brightness = (part === 1 ? 0.48 : 0.64) + 0.31 * rng();
		for (const t of [0, 0.4, 0.73, 1]) {
			const arch = Math.sin(Math.PI * t);
			for (const edge of t === 1 ? [0] : [-1, 0, 1]) {
				const bend =
					width * (edge * (1 - t ** 1.45) + flick * t * t + 0.26 * arch);
				const depth =
					(part === 2 ? -0.007 : -0.029) * (1 - t) +
					lift * (0.13 * t + 0.83 * arch) +
					width * (0.14 - 0.6 * Math.abs(edge)) * (1 - t);
				for (let j = 0; j < 3; j++)
					pos.push(
						at[3 * root + j]! +
							length *
								(dir[j]! * (part === 2 ? t - 0.18 : t) +
									across[j]! * bend +
									ridge[j]! * depth),
					);
				if (s.cat) uv.push(a.uv[2 * root]!, a.uv[2 * root + 1]!);
				else
					uv.push(
						0.5 + 0.5 * edge,
						(0.19 + t * 0.81) * brightness * (1 - 0.29 * Math.abs(edge)),
					);
				for (let j = 0; j < 4; j++) {
					of.push(a.of[4 * root + j]!);
					hold.push(a.hold[4 * root + j]!);
				}
			}
		}
		fitTips(root, start);
		for (let row = 0; row < 3; row++)
			for (let k = 0; k < 2; k++) {
				const i = start + 3 * row + k;
				if (row === 2) idx.push(i, i + 1, start + 9);
				else idx.push(i, i + 1, i + 3, i + 1, i + 4, i + 3);
			}
	}
	for (const side of [-1, 1]) {
		if (s.cat) {
			const { tufts } = s.cat;
			if (tufts > 0)
				for (let j = -2; j <= 2; j++) {
					lock(
						2,
						side,
						0.99,
						0.56 + 0.18 * j,
						[
							side * (0.021 + 0.009 * j) * tufts,
							(0.084 - 0.013 * Math.abs(j)) * tufts,
							-0.019 * tufts,
						],
						0.0035 * tufts,
						0.006,
					);
				}
			if (s.coat.kind !== "long") continue;
			// Stagger the layers and comb the outer hairs down into the bib.
			for (let j = 0; j < 46; j++) {
				const frac = j / 45,
					fall = 0.57 + 0.36 * rng();
				lock(
					1,
					side,
					0.858 + 0.049 * rng(),
					1.04 + frac * 1.37,
					[
						side * fall * (0.032 + 0.043 * Math.sin(Math.PI * frac)),
						-fall * (0.062 + 0.047 * frac),
						-fall * (0.092 + 0.015 * frac),
					],
					0.003 + 0.005 * rng(),
					0.011,
				);
			}
		}
		const bib = 0.81 + 0.26 * s.coat.ruff;
		const locks = s.cat ? 29 : 8;
		for (let j = 0; j < locks; j++) {
			const angle = 1.38 + j * (s.cat ? 0.061 : 0.23);
			const station = (j % 2 ? 0.76 : 0.804) + 0.009 * rng();
			lock(
				1,
				side,
				station,
				angle,
				[
					side * (0.028 + (0.009 * j) / (locks - 1)) * bib,
					-(0.121 + 0.016 * (j % 3)) * bib,
					-0.07 + (0.01 * j) / (locks - 1),
				],
				s.cat ? 0.007 + 0.012 * rng() : 0.046,
				0.017,
			);
		}
		const fore = side > 0 ? 4 : 5,
			hind = fore + 2;
		for (let j = 0; j < 4; j++) {
			lock(
				fore,
				side,
				0.29 + j * 0.073,
				1.02,
				[side * 0.02, -0.109 + 0.011 * j, -0.079 + 0.007 * j],
				0.026,
				0.016,
			);
			lock(
				hind,
				side,
				0.155 + j * 0.077,
				0.85,
				[side * 0.011, -0.155 + 0.012 * j, -0.092 + 0.01 * j],
				0.043,
				0.022,
			);
		}
		if (s.tail.kind === "bushy") {
			const brush = 0.5 + 0.5 * s.tail.bushiness;
			for (let j = 0; j < 9; j++) {
				const t = 0.079 + 0.084 * j;
				const fan = brush * Math.sin(Math.PI * t);
				lock(
					3,
					side,
					t,
					1.96 + 0.14 * Math.sin(j * 2.21),
					[
						side * 0.004,
						-(0.014 + 0.128 * fan) * brush,
						-(0.109 + 0.008 * t) * brush,
					],
					0.045 * brush,
					0.009,
				);
			}
		}
	}
	const piece = makeSolidPiece(
		"feathering",
		pos,
		uv,
		idx,
		of,
		hold,
		s.coat.baseColour,
		s.coat.subColour,
		true,
		true,
	);
	if (piece && s.cat) piece.coatUV = true;
	return piece;
}

// Blade count per square shoulder height, comb direction in body space,
// and how far the hair lifts from the tangent. The muzzle fans sideways.
const catNap = {
	face: { density: 29300, y: 0, z: -0.93, lift: 0.365, length: 0.02 },
	ear: { density: 14400, y: 0.82, z: 0.21, lift: 0.23, length: 0.015 },
	neck: { density: 7900, y: -0.95, z: -0.41, lift: 0.36, length: 0.042 },
	body: { density: 2050, y: -0.21, z: -0.93, lift: 0.28, length: 0.033 },
	tail: { density: 3100, y: 0.35, z: -0.93, lift: 0.28, length: 0.033 },
	leg: { density: 1400, y: -0.9, z: -0.26, lift: 0.26, length: 0.023 },
};

/** Sample the coat by area so the dense rings at the muzzle don't grow
 * more hairs than the cheeks. Each tapered tip inherits its root colour
 * and the closest corner's joint weights. */
function guardHairs(a: MadeAnimal) {
	const { at, anat, skin, normal, shoulderHeight: h, settled: s } = a;
	const pos: number[] = [],
		uv: number[] = [],
		idx: number[] = [],
		of: number[] = [],
		hold: number[] = [];
	const fitTips = floorFitter(a, pos);
	const { kind } = s.coat;
	const species = s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species;
	const bigCat = species === "tiger" || species === "lion";
	const tanuki = species === "tanuki";
	const eyeClearance =
		species === "tanuki"
			? 0.061
			: species === "boar"
				? 0.045
				: smallAnimal(species)
					? 0.096
					: 0;
	const scale = kind === "long" ? 1.69 : kind === "double" ? 1.21 : 1;
	const head = BONE_INDEX.head * 3;
	const y0 = a.rest.tail[head + 1]!,
		z0 = a.rest.tail[head + 2]!;
	for (let j = 0; j < skin.length; j += 3) {
		const i = skin[j]!,
			b = skin[j + 1]!,
			c = skin[j + 2]!;
		const k = 5 * i,
			part = anat[k + 3]!,
			station = anat[k]!,
			angle = anat[k + 1]!,
			t = anat[k + 2]!;
		const ear = part === 2,
			tail = part === 3,
			leg = part >= 4 && part <= 7;
		if (part > 7 || (tail && (t < 0.08 || species === "mouse"))) continue;
		const brush =
			tail &&
			(species === "squirrel" ||
				species === "tanuki" ||
				species === "fox" ||
				species === "rabbit");
		const ruffSide =
			part === 1 &&
			(species === "tanuki" || species === "fox") &&
			station > 0.811 &&
			station < (species === "tanuki" ? 0.91 : 0.903) &&
			angle > 0.759 &&
			angle < (species === "tanuki" ? 2.474 : 2.035);
		const undercoat =
			tanuki &&
			(part === 0 || (part === 1 && station < 0.875) || (leg && t < 0.29));
		const earTuft = ear && tanuki && angle > 0.131 && t < 0.941;
		const plume = ear && species === "squirrel" && t > 0.661;
		const ridge =
			species === "boar" && part < 2 && angle < 0.593 && station < 0.837;
		const face = part === 1 && station > 0.845;
		const ruff = part === 1 && !face;
		const fringe = ear && angle > 0.12 && angle < 0.72 && t < 0.68;
		const groom = face
			? catNap.face
			: ear
				? catNap.ear
				: ruff
					? catNap.neck
					: tail
						? catNap.tail
						: leg
							? catNap.leg
							: catNap.body;
		// Seed each triangle independently. Changing the ear length
		// mustn't shuffle all the hairs along the back.
		const random = rngOf(191 + s.seed * 67 + Math.imul(j, 8191));
		const ex = at[3 * b]! - at[3 * i]!,
			ey = at[3 * b + 1]! - at[3 * i + 1]!,
			ez = at[3 * b + 2]! - at[3 * i + 2]!;
		const fx = at[3 * c]! - at[3 * i]!,
			fy = at[3 * c + 1]! - at[3 * i + 1]!,
			fz = at[3 * c + 2]! - at[3 * i + 2]!;
		const area =
			(0.5 *
				Math.hypot(ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx)) /
			(h * h);
		const count = Math.floor(
			area *
				groom.density *
				(plume
					? 7
					: brush
						? 3.46
						: ruffSide
							? 3.7
							: ridge
								? 3
								: earTuft
									? 3.25
									: undercoat
										? 2.15
										: 1) *
				(species === "sheep"
					? face
						? 1.95
						: 2.69
					: face && (bigCat || species === "goat")
						? 1.67
						: 1) +
				random(),
		);
		for (let n = 0; n < count; n++) {
			// Uniform barycentric sample, including the triangle boundary.
			const u = Math.sqrt(random()),
				v = u * random(),
				w = u - v;
			const sample = (data: Float32Array, d: number, m: number) =>
				data[i * d + m]! * (1 - u) +
				v * data[b * d + m]! +
				w * data[c * d + m]!;
			const x = at[3 * i]! + ex * v + fx * w,
				y = at[3 * i + 1]! + ey * v + fy * w,
				z = at[3 * i + 2]! + ez * v + fz * w;
			const up = (y - y0) / h,
				lateral = Math.abs(x) / h,
				forward = (z - z0) / h;
			const side = Math.sign(x);
			const cheek = face
				? ramp(0.126, 0.206, lateral) * ramp(0.21, 0.073, up)
				: 0;
			const chin = face
				? ramp(bigCat ? -0.082 : -0.055, bigCat ? -0.135 : -0.118, up)
				: 0;
			const beard =
				face && species === "tiger"
					? ramp(0.093, 0.156, lateral) *
						ramp(0.099, 0.013, up) *
						ramp(-0.232, -0.146, forward)
					: 0;
			const crown = face ? ramp(0.14, 0.257, up) : 0;
			const forelock =
				face && species === "goat"
					? ramp(0.151, 0.207, up) * ramp(-0.259, -0.167, forward)
					: 0;
			const fleece =
				species === "sheep" && !ear && !tail
					? s.coat.wool *
						(leg
							? ramp(0.287, 0.098, t)
							: face
								? Math.max(
										ramp(-0.137, -0.219, forward),
										ramp(0.156, 0.213, up),
									)
								: 1)
					: 0;
			// Leave the eyelids, mouth and nose clear at all expressions.
			const pad = 0.37 * ramp(0.039, 0.071, lateral) * ramp(0.048, -0.013, up);
			const cover =
				face && a.family === "ungulate"
					? Math.max(forelock, fleece, 0.412 * ramp(0.151, 0.224, up))
					: face
						? Math.max(
								cheek,
								beard,
								chin,
								crown,
								pad,
								ramp(-0.128, -0.218, forward),
							)
						: 1;
			if (cover < 0.19 || (leg && y < 0.125 * h)) continue;
			if (face && eyeClearance > 0) {
				const eye = a.eye[0]! * 3;
				if (
					Math.hypot(
						Math.abs(x) - Math.abs(at[eye]!),
						y - at[eye + 1]!,
						z - at[eye + 2]!,
					) <
					eyeClearance * h
				)
					continue;
			}
			let nx = sample(normal, 3, 0),
				ny = sample(normal, 3, 1),
				nz = sample(normal, 3, 2);
			const magnitude = Math.hypot(nx, ny, nz) || 1;
			nx /= magnitude;
			ny /= magnitude;
			nz /= magnitude;
			const flowX = ear
				? (fringe ? -0.38 : 0.28) * side
				: face
					? 0.61 * side * (1 - crown) * (bigCat ? 1 - 0.97 * chin : 1)
					: 0;
			const flowY = earTuft
				? 0.947
				: undercoat
					? -0.36 - 0.426 * ramp(1.021, 0.471, y / h)
					: plume
						? 1.055
						: brush && species === "squirrel"
							? Math.cos(4.595 * t - 1.57)
							: forelock > 0
								? -0.824
								: face
									? 0.25 * crown -
										0.58 * cheek -
										(bigCat ? 0.787 : 0.3) * chin -
										0.848 * beard
									: groom.y;
			const flowZ = earTuft
				? 0.339
				: undercoat
					? -0.853
					: brush && species === "squirrel"
						? Math.sin(4.595 * t - 1.57)
						: forelock > 0
							? 0.458
							: groom.z;
			const reach =
				(brush
					? 0.672
					: ridge
						? 0.588
						: ruffSide
							? 0.473
							: undercoat
								? 0.282
								: 0) +
				0.68 * fleece +
				groom.lift * (0.71 + 0.7 * random());
			const dot = nx * flowX + ny * flowY + nz * flowZ;
			const dx = flowX + (reach - dot) * nx + (random() - 0.5) * 0.32;
			const dy = flowY + (reach - dot) * ny + (random() - 0.5) * 0.32;
			const dz = flowZ + (reach - dot) * nz + (random() - 0.5) * 0.25;
			const size =
				forelock > 0
					? 0.045
					: fleece > 0
						? 0.026 + 0.009 * fleece
						: fringe
							? 0.029
							: groom.length +
								0.018 * cheek +
								0.029 * beard +
								(bigCat ? 0.019 : 0.007) * chin;
			const len =
				h *
				(plume
					? 0.092 * ramp(0.635, 0.929, t)
					: brush
						? species === "squirrel"
							? 0.149
							: tanuki
								? 0.093
								: 0.059
						: ridge
							? 0.044 + 0.055 * station
							: ruffSide
								? species === "tanuki"
									? 0.039 + 0.046 * ramp(0.914, 0.841, station)
									: 0.046
								: earTuft
									? 0.044 * ramp(0.985, 0.42, t)
									: undercoat
										? (0.051 + 0.034 * ramp(0.967, 0.532, y / h)) *
											(part === 1
												? 0.34 + 0.66 * ramp(0.875, 0.801, station)
												: leg
													? 0.46 + 0.54 * ramp(0.29, 0.177, t)
													: 1)
										: size) *
				(ear ? 1 : scale) *
				cover *
				(0.46 + 0.68 * random());
			// Turn neighbouring blades around the shaft so a side view
			// still catches a cross-section of the fur at the silhouette.
			const ax = dy * nz - dz * ny,
				ay = dz * nx - dx * nz,
				az = dx * ny - dy * nx;
			const twist = (random() - 0.5) * 2.86;
			const width =
				h *
				((plume || brush || ridge || ruffSide
					? 0.0017
					: undercoat || earTuft
						? 0.00138
						: 0.00048) +
					0.00084 * random() +
					0.00068 * fleece +
					0.00044 * forelock) *
				Math.sqrt(cover);
			const flat = width * Math.cos(twist),
				rolled = width * Math.sin(twist);
			const sx = ax * flat + (dy * az - dz * ay) * rolled;
			const sy = ay * flat + (dz * ax - dx * az) * rolled;
			const sz = az * flat + (dx * ay - dy * ax) * rolled;
			const start = pos.length / 3;
			const root = 1 - u > Math.max(v, w) ? i : v > w ? b : c;
			const tu = sample(a.uv, 2, 0),
				tv = sample(a.uv, 2, 1);
			for (const edge of [-1, 1, 0]) {
				const along = edge ? -0.09 * len : len;
				pos.push(
					x + dx * along + edge * sx,
					y + dy * along + edge * sy,
					z + dz * along + edge * sz,
				);
				uv.push(tu, tv);
				for (let q = 4 * root; q < 4 * root + 4; q++) {
					of.push(a.of[q]!);
					hold.push(a.hold[q]!);
				}
			}
			fitTips(root, start);
			idx.push(start, start + 1, start + 2);
		}
	}
	const piece = makeSolidPiece(
		"guard_hairs",
		pos,
		uv,
		idx,
		of,
		hold,
		s.coat.baseColour,
		s.coat.subColour,
		true,
		true,
	);
	if (piece) piece.coatUV = true;
	return piece;
}

/** Clumps are distributed by area, not vertex density. Each lock follows
 * the joints at its root, including across the head/neck transition. */
function clumps(
	a: MadeAnimal,
	kind: "mane" | "fleece" | "goat_beard",
	amount: number,
) {
	if (amount <= 0.02) return null;
	const { at, normal, anat, skin, of, hold, shoulderHeight: h, settled: s } = a;
	const pos: number[] = [],
		uv: number[] = [],
		idx: number[] = [],
		bones: number[] = [],
		weights: number[] = [];
	const wool = kind === "fleece",
		mane = kind === "mane";
	const y0 = a.rest.tail[BONE_INDEX.head * 3 + 1]!,
		z0 = a.rest.tail[BONE_INDEX.head * 3 + 2]!;
	const fit = floorFitter(a, pos);
	const rand = rngOf(5631 + s.seed * 217);
	for (let j = 0; j < skin.length; j += 3) {
		const i = skin[j]!,
			b = skin[j + 1]!,
			c = skin[j + 2]!;
		const p = anat[5 * i + 3]!,
			u = anat[5 * i]!,
			t = anat[5 * i + 2]!;
		if (p === 2 || p === 3 || p === 8) continue;
		if (mane && (p > 1 || u < 0.51 || u > 0.928)) continue;
		if (wool && (p >= 4 ? t > 0.32 : u > 0.931)) continue;
		if (!mane && !wool && (p !== 1 || u < 0.942 || u > 0.984)) continue;
		const ex = at[3 * b]! - at[3 * i]!,
			ey = at[3 * b + 1]! - at[3 * i + 1]!,
			ez = at[3 * b + 2]! - at[3 * i + 2]!;
		const fx = at[3 * c]! - at[3 * i]!,
			fy = at[3 * c + 1]! - at[3 * i + 1]!,
			fz = at[3 * c + 2]! - at[3 * i + 2]!;
		const area =
			Math.hypot(ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx) /
			(2 * h * h);
		const density = wool ? (u > 0.849 ? 3620 : 1286) : mane ? 2910 : 41500;
		const count = Math.floor(area * density + rand());
		for (let k = 0; k < count; k++) {
			const r = Math.sqrt(rand()),
				v = r * rand(),
				w = r - v;
			const x = at[3 * i]! + v * ex + w * fx,
				y = at[3 * i + 1]! + v * ey + w * fy,
				z = at[3 * i + 2]! + v * ez + w * fz;
			const dy = (y - y0) / h,
				dz = (z - z0) / h,
				ax = Math.abs(x) / h;
			const root = 1 - r > Math.max(v, w) ? i : v > w ? b : c;
			const nx = normal[root * 3]!,
				ny = normal[root * 3 + 1]!,
				nz = normal[root * 3 + 2]!;
			const bind = [
				...of.subarray(4 * root, 4 * root + 4),
				...hold.subarray(4 * root, 4 * root + 4),
			];
			const start = pos.length / 3;
			if (wool) {
				const crown = p === 1 && u > 0.838;
				const cap =
					ramp(0.137 + 0.043 * ramp(0.034, 0.091, ax), 0.211, dy) *
					ramp(-0.063, -0.131, dz);
				const cheek = ramp(-0.094, -0.174, dz) * ramp(0.153, 0.026, dy);
				const fade = crown
					? Math.max(cap, cheek, ramp(-0.197, -0.266, dz))
					: p >= 4
						? ramp(0.341, 0.096, t)
						: 1;
				const size =
					h *
					amount *
					fade *
					(crown ? 0.025 + 0.026 * cap : 0.038) *
					(0.655 + 0.692 * rand());
				if (size < h * 0.009) continue;
				fleeceLock(
					pos,
					uv,
					idx,
					bones,
					weights,
					[x, y, z],
					[nx, ny, nz],
					size,
					bind,
					rand,
				);
			} else if (mane) {
				const brow = ramp(0.077, 0.233, dy);
				const face = ramp(-0.26, -0.115, dz);
				const border = Math.max(
					ramp(0.109, 0.158, ax),
					ramp(0.191, 0.255, dy),
					ramp(-0.074, -0.167, dy),
				);
				const reach =
					amount *
					ramp(0.509, 0.679, u) *
					(1 - face * (1 - border)) *
					ramp(-0.057, -0.148, dz);
				if (reach < 0.07) continue;
				const crest = brow * ramp(0.205, 0.072, ax);
				const sweep = ramp(0.006, 0.115, dy) * ramp(0.073, 0.183, ax);
				const comb = crest * 1.16 - (1 - crest) * 0.951 + 0.342 * sweep;
				const wave = Math.sin(53 * dy + 31 * dz + 3.2 * Math.cos(24 * ax));
				const ruff = ramp(0.175, 0.113, dy) * ramp(-0.28, -0.09, dy);
				const apron = ramp(-0.46, -0.26, dy);
				const len =
					h * reach * (0.079 + rand() * 0.079) * (0.41 + 0.59 * apron);
				const width =
					h *
					reach *
					(rand() < 0.56 ? 0.0009 + 0.004 * rand() : 0.005 + 0.012 * rand());
				const inset = 0.56 * width + 0.003 * h;
				addLockTuft(
					pos,
					uv,
					idx,
					bones,
					weights,
					[x - nx * inset, y - ny * inset, z - nz * inset],
					[
						0.56 * nx +
							Math.tanh((x / h) * 11) *
								(0.077 +
									0.12 * rand() +
									0.254 * ruff +
									0.41 * brow +
									0.228 * wave +
									0.167 * sweep) +
							0.201 * crest,
						comb + 0.19 * ny + 0.116 * rand(),
						-0.044 - 0.247 * rand() + 0.679 * nz - 0.88 * brow,
					],
					len * (1 - 0.165 * brow + 0.141 * sweep),
					width * (1 - 0.635 * crest),
					0.542 - 0.196 * crest + 0.087 * wave,
					bind,
				);
			} else {
				if (ny > -0.56 || ax > 0.047 || dz > -0.023) continue;
				const len =
					h *
					amount *
					(0.111 + rand() * 0.067 - 1.75 * ax) *
					(0.574 + 0.557 * ramp(-0.106, -0.034, dz));
				addLockTuft(
					pos,
					uv,
					idx,
					bones,
					weights,
					[x, y + 0.009 * h, z],
					[
						(-x / h) * 2.83 + 0.243 * (rand() - 0.5),
						-1,
						-0.386 + 0.299 * (rand() - 0.5) + 0.14 * Math.cos(107 * ax),
					],
					len,
					h * (0.00091 + rand() ** 2 * 0.0081),
					0.095,
					bind,
					0.119 * Math.sin(116 * dz + 2 * rand()) + 0.032,
				);
			}
			fit(root, start);
		}
	}
	const coat = s.coat;
	const piece = makeSolidPiece(
		kind,
		pos,
		uv,
		idx,
		bones,
		weights,
		mane ? "#45291e" : wool ? coat.subColour : coat.accentColour,
		mane ? "#af7644" : coat.baseColour,
		!wool,
		false,
		0,
	);
	return piece;
}

export function buildFurPieces(
	settled: SettledAnimal,
	animal: MadeAnimal,
): Piece[] {
	const pieces: Piece[] = [];
	const H = animal.shoulderHeight;

	if (animal.portrait && (!settled.cat || settled.mixAmount < 0.5)) {
		const hairs = guardHairs(animal);
		if (hairs) pieces.push(hairs);
	}
	if (settled.coat.kind === "long" || settled.cat?.tufts) {
		const fringe = feathering(animal);
		if (fringe) pieces.push(fringe);
	}
	const { coat } = settled;
	if (coat.beard > 0.02) {
		const beard = clumps(
			animal,
			"goat_beard",
			coat.beard * ramp(0.1, 0.9, settled.age),
		);
		if (beard) pieces.push(beard);
	}
	const species = settled.mixAmount >= 0.5 ? settled.mixWith : settled.species;
	if (species === "lion") {
		const mane = clumps(
			animal,
			"mane",
			coat.mane * ramp(0.35, 0.94, settled.age),
		);
		if (mane) pieces.push(mane);
	}
	if (species === "sheep") {
		const fleece = clumps(animal, "fleece", coat.wool);
		if (fleece) pieces.push(fleece);
	}
	// Fan the terminal tuft along the last tail bone.
	if (settled.tail.bushiness > 0.25 && settled.tail.kind === "tufted") {
		const amt = settled.tail.bushiness;
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		const of: number[] = [];
		const hold: number[] = [];
		const ti = BONE_INDEX.tail5 * 3;
		const end: Vec3 = [
			animal.rest.tail[ti]!,
			animal.rest.tail[ti + 1]!,
			animal.rest.tail[ti + 2]!,
		];
		const w = [BONE_INDEX.tail5, 0, 0, 0, 255, 0, 0, 0];
		const rand = rngOf(settled.seed + 513);
		const dir = end.map((x, k) => (x - animal.rest.head[ti + k]!) / H);
		for (let j = 0; j < 83; j++) {
			addLockTuft(
				pos,
				uv,
				idx,
				of,
				hold,
				end.map((x, k) => x - dir[k]! * H * 0.25) as Vec3,
				dir.map((x) => x + 0.166 * (rand() - 0.5)) as Vec3,
				(0.119 + rand() * 0.097) * H * amt,
				(0.006 + rand() * 0.023) * H * amt,
				0.19,
				w,
			);
		}
		floorFitter(animal, pos, of, hold)(0, 0);
		const p = makeSolidPiece(
			"tail_tuft",
			pos,
			uv,
			idx,
			of,
			hold,
			settled.coat.accentColour,
			"#37271e",
			true,
		);
		if (p) pieces.push(p);
	}

	return pieces;
}
