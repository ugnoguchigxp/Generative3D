/** Details in the local frame of the muzzle. Width, depth, and jaw
 * clearance come from the finished (morphed) skin, in metres. */
import { MathUtils } from "three";
import { catFacialMotion } from "./cat-face";
import { rngOf, smallAnimal, woodlandEyeAngle } from "./species";
import { bigCatLip, lipSpan } from "./wildlife-paint";
import { follicles } from "./cat-paint";
import type { MotionFrame } from "./motion";
import type { MadeAnimal } from "./animal";
import { facing, type Piece } from "./piece";
import { BONE_INDEX } from "./rig";

type Point = [number, number, number];

export function surfaceOf(a: MadeAnimal) {
	const tris: number[] = [];
	for (let i = 0; i < a.skin.length; i += 3) {
		const v = a.skin[i]!;
		if (a.anat[v * 5 + 3] === 1 && a.anat[v * 5]! > 0.83)
			tris.push(3 * v, 3 * a.skin[i + 1]!, 3 * a.skin[i + 2]!);
	}
	// Horizontal ray from inside the muzzle. Interpolate the horizontal
	// slice of each candidate triangle, keeping the nearest outward hit.
	return (z: number, y: number, angle: number, x = 0): Point => {
		const dx = Math.sin(angle),
			dz = Math.cos(angle),
			v = a.at;
		let t = Infinity;
		for (let i = 0; i < tris.length; i += 3) {
			const p = tris[i]!,
				q = tris[i + 1]!,
				r = tris[i + 2]!;
			const py = v[p + 1]! - y,
				qy = v[q + 1]! - y,
				ry = v[r + 1]! - y;
			if (Math.min(py, qy, ry) > 0 || Math.max(py, qy, ry) < 0) continue;
			const px = (v[p]! - x) * dz - (v[p + 2]! - z) * dx;
			const qx = (v[q]! - x) * dz - (v[q + 2]! - z) * dx;
			const rx = (v[r]! - x) * dz - (v[r + 2]! - z) * dx;
			const u = qx * ry - qy * rx,
				w = rx * py - ry * px,
				k = px * qy - py * qx;
			const det = u + w + k;
			if (det === 0 || u / det < 0 || w / det < 0 || k / det < 0) continue;
			const hit =
				(dx * (u * v[p]! + w * v[q]! + k * v[r]!) +
					dz * (u * v[p + 2]! + w * v[q + 2]! + k * v[r + 2]!)) /
					det -
				x * dx -
				z * dz;
			if (hit > 0) t = Math.min(t, hit);
		}
		if (!Number.isFinite(t)) t = 0;
		return [x + dx * t, y, z + dz * t];
	};
}

function detail(name: string, top: string, bottom = top) {
	const positions: number[] = [],
		indices: number[] = [],
		uv: number[] = [];
	const of: number[] = [],
		hold: number[] = [];
	const vertex = ([x, y, z]: Point, t: number) => {
		positions.push(x, y, z);
		uv.push(0.5, t);
		of.push(BONE_INDEX.head, 0, 0, 0);
		hold.push(255, 0, 0, 0);
	};
	function oval(
		c: Point,
		w: number,
		h: number,
		d: number,
		taper = 0,
		segments = 12,
		shape?: (angle: number, v: number) => Point,
		slope = 0,
	) {
		const base = positions.length / 3,
			n = shape ? 18 : 6;
		for (let i = 0; i <= n; i++) {
			const y = Math.cos((i * Math.PI) / n),
				r = Math.sin((i * Math.PI) / n);
			for (let j = 0; j < segments; j++) {
				const th = (j * 2 * Math.PI) / segments;
				vertex(
					shape
						? shape(th, y)
						: [
								c[0] + w * r * Math.sin(th) * (1 + taper * y),
								c[1] + y * h,
								c[2] + d * r * Math.cos(th) + h * y * slope,
							],
					i / n,
				);
				if (i === n) continue;
				const p = base + i * segments + j,
					q = base + i * segments + ((j + 1) % segments);
				if (i > 0) indices.push(p, q, p + segments);
				if (i < n - 1) indices.push(q, q + segments, p + segments);
			}
		}
	}
	function stroke(points: Point[], radius: number, rounded = false) {
		const base = positions.length / 3;
		for (let i = 0; i < points.length; i++) {
			const [x, y, z] = points[i]!;
			const t = i / (points.length - 1);
			const r =
				radius *
				(rounded
					? Math.sqrt(0.025 + 4 * t * (1 - t)) * (1.42 - 0.97 * t)
					: 1 - t * t * 0.86);
			const before = points[Math.max(0, i - 1)]!,
				after = points[Math.min(points.length - 1, i + 1)]!;
			const dx = after[0] - before[0],
				dy = after[1] - before[1],
				dz = after[2] - before[2];
			const length = Math.hypot(dx, dy, dz) || 1;
			const span = Math.hypot(dx, dz);
			const sx = span ? dz / span : 1,
				sz = span ? -dx / span : 0;
			for (let j = 0; j < 5; j++) {
				const ca = r * Math.cos(j * Math.PI * 0.4),
					sa = (r * Math.sin(j * Math.PI * 0.4)) / length;
				vertex(
					[
						x + sx * ca + dy * sz * sa,
						y + (dz * sx - dx * sz) * sa,
						z + sz * ca - dy * sx * sa,
					],
					t,
				);
				if (!i) continue;
				const p = base + 5 * i + j,
					q = base + 5 * i + ((j + 1) % 5);
				indices.push(p - 5, q - 5, p, q - 5, q, p);
			}
		}
	}
	function finish(): Piece {
		const at = new Float32Array(positions),
			index = new Uint32Array(indices);
		return {
			name,
			at,
			index,
			normal: facing(at, index),
			uv: new Float32Array(uv),
			of: new Uint8Array(of),
			hold: new Uint8Array(hold),
			gradient: [top, bottom],
			outlineScale: 0,
			shadowless: true,
			thin: true,
			art: {
				key: name + top + bottom,
				width: 4,
				height: 32,
				draw(ctx) {
					const g = ctx.createLinearGradient(0, 0, 0, 32);
					g.addColorStop(0, bottom);
					if (name === "mouth") {
						g.addColorStop(0.22, "#66333b");
						g.addColorStop(0.36, "#743f44");
						g.addColorStop(0.52, top);
					}
					g.addColorStop(1, top);
					ctx.fillStyle = g;
					ctx.fillRect(0, 0, 4, 32);
				},
			},
		};
	}
	return { oval, stroke, finish };
}

function addLeatherTexture(nasal: Piece, nw: number) {
	// The leather is smooth across the middle, including the UV seam.
	// Map it in the frontal plane so the grain wraps over both wings.
	for (let i = 0; i < nasal.at.length; i += 3)
		nasal.uv[(2 * i) / 3] = 0.5 + nasal.at[i]! / (2.5 * nw);
	const gradient = nasal.art;
	nasal.art = {
		key: gradient.key + "-leather",
		width: 96,
		height: 64,
		draw(ctx) {
			ctx.save();
			ctx.scale(24, 2);
			gradient.draw(ctx);
			ctx.restore();
			const glint = ctx.createRadialGradient(43, 13, 0, 48, 18, 49);
			glint.addColorStop(0, "rgba(249,210,188,0.34)");
			glint.addColorStop(0.54, "rgba(184,135,113,0.098)");
			glint.addColorStop(1, "rgba(41,24,21,0.53)");
			ctx.fillStyle = glint;
			ctx.fillRect(0, 0, 96, 64);
			const random = rngOf(179);
			for (let i = 0; i < 1480; i++) {
				ctx.fillStyle =
					i % 4 ? "rgba(33,21,19,0.177)" : "rgba(246,201,175,0.167)";
				ctx.fillRect(random() * 96, random() * 64, 1.17, 0.95);
			}
		},
	};
}

interface MuzzleCtx {
	a: MadeAnimal;
	ray: ReturnType<typeof surfaceOf>;
	breed: string;
	cat: boolean;
	bigCat: boolean;
	deer: boolean;
	hoof: boolean;
	little: boolean;
	rabbit: boolean;
	tanuki: boolean;
	wildDog: boolean;
	boar: boolean;
	retriever: boolean;
	origin: number;
	lipOrigin: number;
	y: number;
	z: number;
	w: number;
	depth: number;
	jawDepth: number;
	corner: number;
	pen: number;
}

function buildBoarTusks({ a, ray, y, z, depth }: MuzzleCtx): Piece {
	const s = a.settled;
	const h = a.shoulderHeight;
	const tusks = detail("tusks", "#927962", "#f4e5c2");
	const growth = Math.min(1, (s.age - 0.42) * 1.8) * (0.831 + 0.146 * s.sex);
	for (const sign of [-1, 1]) {
		const base = ray(z - 0.163 * h, y - depth * 0.397, sign * 1.404);
		const points: Point[] = [];
		for (let i = 0; i <= 14; i++) {
			const t = i / 14;
			points.push([
				base[0] + sign * h * growth * (-0.019 + 0.156 * t - 0.113 * t * t),
				base[1] + h * growth * (0.036 * t + 0.081 * t * t),
				base[2] + h * growth * (-0.013 + 0.067 * t - 0.091 * t * t),
			]);
		}
		tusks.stroke(points, h * 0.024 * growth);
	}
	return tusks.finish();
}

function buildCatMouth(line: Point, h: number): Piece[] {
	// Keep the oral cavity under the closed lip in the bind pose.
	const mouth = detail("mouth", "#291d23", "#a66564");
	mouth.oval(
		[0, line[1] - 0.014 * h, line[2] - 0.034 * h],
		0.045 * h,
		0.026 * h,
		0.006 * h,
		0.38,
		20,
	);
	// In the neutral pose the tongue is inside the head. Its own convex
	// surface emerges only after the jaw starts to drop.
	const tongue = detail("tongue", "#cf898a", "#863f4a");
	tongue.oval(
		[0, line[1] - 0.028 * h, line[2] - 0.042 * h],
		0.024 * h,
		0.009 * h,
		0.008 * h,
		-0.16,
		16,
	);
	return [mouth.finish(), tongue.finish()];
}

function buildWhiskers({
	a,
	ray,
	origin,
	y,
	z,
	depth,
	bigCat,
	little,
	wildDog,
	rabbit,
}: MuzzleCtx): Piece[] {
	const s = a.settled;
	const h = a.shoulderHeight;
	const hairs = detail(
		"vibrissae",
		s.cat || bigCat ? "#a99c8c" : "#786052",
		s.cat || bigCat ? "#f3ecda" : "#d8cdb7",
	);
	const eye = 3 * a.eye[0]!;
	const unit = Math.abs(a.at[eye]!);
	for (const sign of [-1, 1])
		for (
			let i = 0;
			i < (s.cat ? follicles.length : bigCat ? 11 : little || wildDog ? 9 : 4);
			i++
		) {
			const tuft = s.cat
				? i * 0.56 + 0.095 * Math.sin(sign + i * 3.7)
				: bigCat
					? i * 0.44 + 0.35 * Math.cos(i * 2.7)
					: little || wildDog
						? i * 0.442
						: i;
			const [u, v] = follicles[i % follicles.length]!;
			const [x0, y0, z0] = s.cat
				? ray(z - 0.24 * h, a.at[eye + 1]! + v * unit, 0, sign * u * unit)
				: ray(
						origin,
						y - depth * (0.044 + tuft * 0.082),
						sign *
							(bigCat
								? 0.372 + 0.114 * tuft + 0.103 * Math.cos(3.16 * i)
								: 0.82 + 0.132 * tuft),
					);
			const pts: Point[] = [];
			for (let j = 0; j <= 6; j++) {
				const t = j / 6;
				const l =
					s.coat.whiskers *
					h *
					(bigCat
						? 0.148 + 0.044 * Math.sin(i * 3.54 + sign) + 0.004 * tuft
						: little
							? 0.311 + 0.068 * Math.sin(i * 2.44 + sign * 0.157)
							: 0.224 + 0.013 * tuft + (s.cat ? 0.03 * Math.sin(i * 1.41) : 0));
				pts.push([
					x0 + sign * l * t - (s.cat ? sign * h * 0.002 * (1 - t) : 0),
					y0 +
						l *
							((s.cat
								? 0.422 - 0.183 * tuft
								: bigCat
									? 0.132 - 0.15 * tuft + 0.201 * Math.sin(4 * i + 0.39 * sign)
									: little || wildDog
										? (rabbit ? 0.084 : 0.369) -
											0.086 * i +
											0.176 * Math.sin(3.17 * i + sign)
										: 0.17 - 0.092 * i) *
								t -
								(little ? 0.144 : 0.24) * t * t),
					z0 +
						l *
							((s.cat
								? 0.26 - 0.033 * tuft
								: little
									? (rabbit ? 0.326 : 0.642) -
										0.133 * i +
										0.127 * Math.sin(i * 1.66)
									: 0.11) *
								t -
								(little ? 0.235 : 0.41) * t * t) -
						(s.cat ? h * 0.001 * (1 - t) : 0),
				]);
			}
			hairs.stroke(
				pts,
				h * (s.cat || bigCat || wildDog ? 0.00069 : little ? 0.00091 : 0.00145),
			);
		}
	const out = [hairs.finish()];
	if (s.cat) {
		// Shorter superciliary whiskers grow above the outer lid.
		const brows = detail("brow_whiskers", "#aa9e8d", "#f0e7ce");
		for (const sign of [-1, 1]) {
			const eye = 3 * (sign > 0 ? BONE_INDEX.eye_l : BONE_INDEX.eye_r);
			for (let i = 0; i < 3; i++) {
				const root = ray(
					z - 0.39 * h,
					a.rest.head[eye + 1]! + (0.067 + 0.009 * i) * h,
					0,
					a.rest.head[eye]! + sign * h * (0.014 + 0.014 * i),
				);
				const points: Point[] = [];
				for (let j = 0; j <= 6; j++) {
					const t = j / 6;
					points.push([
						root[0] + sign * h * (0.069 + 0.028 * i) * t,
						root[1] + h * t * (0.128 - 0.027 * i - 0.033 * t),
						root[2] + h * t * (0.104 - 0.086 * t),
					]);
				}
				brows.stroke(points, h * 0.00062 * s.coat.whiskers);
			}
		}
		out.push(brows.finish());
	}
	return out;
}

function buildLipArc(
	{
		a,
		ray,
		breed,
		cat,
		bigCat,
		deer,
		hoof,
		little,
		rabbit,
		tanuki,
		wildDog,
		boar,
		retriever,
		origin,
		lipOrigin,
		y,
		w,
		depth,
		jawDepth,
		corner,
		pen,
	}: MuzzleCtx,
	sign: -1 | 1,
	smile: number,
): Point[] {
	const s = a.settled;
	const h = a.shoulderHeight;
	const arc: Point[] = [];
	for (let i = 0; i <= 16; i++) {
		const t = i / 16;
		const angle =
			sign *
			t *
			(bigCat
				? 0.901
				: hoof
					? 1.561
					: s.cat
						? 0.842
						: cat
							? 1.41
							: retriever
								? 1.79
								: little
									? rabbit
										? 1.027
										: 1.266
									: wildDog
										? tanuki
											? 1.506
											: 1.396
										: 1.57);
		const arcDepth =
			bigCat || hoof
				? bigCat
					? ((bigCatLip(t) - bigCatLip(0)) * jawDepth) / depth
					: (deer ? 0.11 : 0.158) *
							Math.sin(Math.PI * t) *
							Math.exp(-0.63 * t) -
						(breed === "sheep" ? 0.036 : 0.094) * t ** 3
				: s.cat
					? 0.092 * Math.sin(Math.PI * t) + 0.122 * t
					: rabbit
						? 0.045 * Math.sin(t * Math.PI) + 0.031 * t
						: little || wildDog || boar
							? 0.081 * Math.sin(Math.PI * t) + 0.043 * t - 0.106 * t ** 4
							: 0.11 * Math.sin(Math.PI * t) +
								0.08 * t -
								(retriever ? 0.309 : 0.255) * t ** 4;
		const lineDepth =
			smile < 0
				? MathUtils.lerp(
						arcDepth,
						0.145 * t * t - 0.04 * Math.sin(Math.PI * t),
						-smile,
					)
				: arcDepth - 0.14 * smile * t * t;
		const height = y - corner - depth * (cat ? 0.69 : 1) * lineDepth;
		// The lip ends at the pads, regardless of the length of the bridge.
		const p = bigCat
			? ray(origin, height, 0, sign * t * w * lipSpan)
			: s.cat
				? ray(origin, height, 0, sign * t * Math.min(w * 0.61, 0.079 * h))
				: ray(lipOrigin, height, angle);
		arc.push([
			p[0] + pen * 0.53 * Math.sin(angle),
			height,
			p[2] + pen * 0.53 * Math.cos(angle),
		]);
	}
	return arc;
}

export function muzzleDetails(a: MadeAnimal, smile = 0): Piece[] {
	const s = a.settled;
	const breed = s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species;
	const cat = breed === "cat";
	const bigCat = breed === "lion" || breed === "tiger";
	const deer = breed === "deer";
	const hoof = deer || breed === "goat" || breed === "sheep";
	const little = smallAnimal(breed);
	const tanuki = breed === "tanuki";
	const rabbit = breed === "rabbit";
	const wildDog = breed === "fox" || tanuki;
	const boar = breed === "boar";
	const shaped = !!s.cat || hoof || bigCat || wildDog || little;
	const retriever = breed === "retriever" || breed === "golden";
	const nose = detail(
		"nose",
		s.look.noseColour,
		boar
			? "#8d695d"
			: little
				? "#d59889"
				: hoof && !deer
					? breed === "sheep"
						? "#bb8781"
						: "#a97564"
					: s.cat || breed === "tiger"
						? "#693f3b"
						: cat
							? "#815c55"
							: retriever
								? "#463934"
								: "#292321",
	);
	const ink = detail(
		"muzzle",
		retriever ? "#201918" : bigCat ? "#211a19" : "#372723",
		bigCat ? "#31221e" : hoof ? "#201817" : "#4b3730",
	);
	const h = a.shoulderHeight;
	const y = a.rest.tail[BONE_INDEX.head * 3 + 1]!;
	const z = a.rest.tail[BONE_INDEX.head * 3 + 2]!;
	let w = 0,
		depth = 0,
		length = 0;
	for (let i = 0; i < a.at.length / 3; i++) {
		const station = a.anat[5 * i]!;
		if (a.anat[5 * i + 3] !== 1) continue;
		if (station > 0.975) w = Math.max(w, Math.abs(a.at[i * 3]!));
		if (station > 0.962) depth = Math.max(depth, y - a.at[i * 3 + 1]!);
		if (station > 0.946) length = Math.max(length, z - a.at[i * 3 + 2]!);
	}
	const ray = surfaceOf(a);
	const nw =
			w *
			(s.cat
				? 0.263 * (1 + 0.15 * s.cat.noseWidth)
				: bigCat
					? 0.528
					: hoof
						? deer
							? 0.755
							: breed === "sheep"
								? 0.638
								: 0.705
						: cat
							? 0.306
							: boar
								? 0.897
								: little
									? breed === "mouse"
										? 0.309
										: rabbit
											? 0.218
											: 0.248
									: tanuki
										? 0.566
										: wildDog
											? 0.575
											: retriever
												? 0.514
												: 0.507),
		nh = Math.min(
			nw *
				(s.cat
					? 0.61
					: bigCat
						? 0.512
						: hoof
							? deer
								? 0.602
								: breed === "sheep"
									? 0.497
									: 0.442
							: boar
								? 0.848
								: rabbit
									? 0.493
									: 0.72),
			depth * (boar ? 0.644 : 0.49),
		);
	const ny =
			y +
			(s.cat
				? 0.43
				: bigCat
					? 0.028
					: hoof
						? deer
							? 0.152
							: 0.062
						: retriever
							? 0.3
							: boar
								? -0.029
								: 0.16) *
				nh,
		nz =
			bigCat || hoof
				? ray(z - 0.08 * h, ny, 0)[2] + (hoof ? -0.245 * nw : 0.0005 * h)
				: z -
					(s.cat
						? -0.003
						: cat
							? 0.001
							: boar
								? 0.03
								: tanuki
									? 0.01
									: rabbit
										? 0.011
										: 0.006) *
						h;
	// The two wings are broader than the central lip. The crease and
	// each nostril are strokes on this same surface, even at profile.
	const leather = (angle: number, v: number): Point => {
		const r = Math.sqrt(Math.max(0, 1 - v * v));
		const x =
			Math.sin(angle) *
			r *
			(1 +
				(bigCat
					? 0.687
					: hoof
						? deer
							? 0.104
							: 0.246
						: tanuki
							? 0.098
							: little && !rabbit
								? 0.094
								: 0.43) *
					v);
		const groove = Math.exp(-x * x * 33);
		const wings = Math.exp(-((Math.abs(x) - 0.69) ** 2) * 14);
		const hollow = Math.exp(
			-((Math.abs(x) - 0.59) ** 2) * 27 - (v + 0.086) ** 2 * 19,
		);
		return [
			nw * x,
			ny +
				nh *
					(v +
						(hoof ? 0.132 : 0.104) * wings -
						(bigCat ? 0.057 : hoof ? 0.095 : little ? 0.034 : 0.077) * groove),
			nz +
				nw *
					(((bigCat ? 0.396 : hoof ? 0.492 : 0.63) - 0.115 * hollow) *
						r *
						Math.cos(angle) +
						(hoof ? 0.006 : 0.091) * wings -
						(hoof ? 0.046 : 0.074) * groove -
						(bigCat ? 0.224 : hoof ? 0.172 : tanuki ? 0.206 : 0.31) * v),
		];
	};
	// A boar's flattened digging disc turns up at the rim. Recess
	// the two nostrils into the front surface.
	const disc = (angle: number, v: number): Point => {
		const r = Math.sqrt(Math.max(0, 1 - v * v)),
			x = r * Math.sin(angle),
			forward = r * Math.cos(angle);
		const pit = Math.exp(
			-(((Math.abs(x) - 0.43) / 0.208) ** 2 + (v / 0.27) ** 2),
		);
		const relief =
			forward > 0
				? 0.396 * forward ** 0.48 - 0.083 * pit * forward
				: -0.68 * (-forward) ** 0.638;
		return [
			nw * x * (1 - 0.079 * v),
			ny + nh * v,
			nz + nw * (relief + 0.304 * v),
		];
	};
	nose.oval(
		[0, ny, nz],
		nw,
		nh,
		nw * (s.cat ? 0.61 : boar ? 0.438 : 0.66),
		boar ? -0.088 : 0.36,
		shaped || boar ? 44 : 20,
		shaped ? leather : boar ? disc : undefined,
	);
	const jawDepth = a.at[3 * a.eye[0]! + 1]! - y + depth;
	const corner = bigCat
		? depth - (1 - bigCatLip(0)) * jawDepth
		: depth *
			(boar
				? 0.542
				: little
					? rabbit
						? 0.379
						: 0.401
					: wildDog
						? 0.551
						: hoof
							? 0.633
							: s.cat
								? 0.278
								: cat
									? 0.427
									: 0.42);
	const origin =
		z -
		(bigCat
			? 0.117 * h
			: hoof
				? 0.055 * h
				: s.cat
					? 0.128 * h
					: Math.min(length * 0.63, w * 1.08));
	const lipOrigin = tanuki
		? z - 0.19 * h
		: boar
			? z - 0.209 * h
			: little
				? z - (rabbit ? 0.086 : 0.144) * h
				: origin;
	const line = ray(lipOrigin, y - corner, 0);
	const pen =
		Math.min(w * 0.061, depth * 0.061) *
		(s.cat
			? 0.234
			: bigCat
				? 0.641
				: hoof
					? 0.427
					: little
						? 0.279
						: wildDog
							? tanuki
								? 0.536
								: 0.517
							: boar
								? 0.531
								: 1);
	const philtrum: Point[] = [];
	if (shaped) {
		// Keep the groove in contact with the snout, including short faces.
		for (let i = 0; i <= 8; i++) {
			const p = ray(
				lipOrigin,
				MathUtils.lerp(ny - nh * 0.53, line[1], i / 8),
				0,
			);
			p[2] += pen * 0.6;
			philtrum.push(p);
		}
	}
	if (!boar)
		ink.stroke(
			shaped
				? philtrum
				: [
						[0, ny - nh * 0.5, nz + nw * 0.43],
						[0, y - corner * 0.79, line[2] + 0.004 * h],
						[0, line[1], line[2] + 0.004 * h],
					],
			pen * 0.78,
		);
	const ctx: MuzzleCtx = {
		a,
		ray,
		breed,
		cat,
		bigCat,
		deer,
		hoof,
		little,
		rabbit,
		tanuki,
		wildDog,
		boar,
		retriever,
		origin,
		lipOrigin,
		y,
		z,
		w,
		depth,
		jawDepth,
		corner,
		pen,
	};
	for (const sign of [-1, 1] as const) {
		if (shaped) {
			const wing: Point[] = [];
			for (let j = 0; j <= 12; j++) {
				const t = j / 12;
				const p = leather(
					sign *
						(bigCat
							? 0.174 + 1.394 * t
							: hoof
								? 0.238 + 1.176 * t
								: tanuki
									? 0.325 + 0.797 * t
									: 0.394 + 0.905 * t),
					bigCat
						? -0.606 + 0.83 * t + 0.141 * Math.sin(1.99 * Math.PI * t)
						: hoof
							? -0.683 + 1.067 * t + 0.131 * Math.sin(Math.PI * 2.15 * t - 1.2)
							: -0.164 + 0.229 * Math.sin(0.92 * Math.PI * t) - 0.036 * t,
				);
				p[2] += 0.001 * h;
				wing.push(p);
			}
			ink.stroke(
				wing,
				(bigCat ? 0.154 : hoof ? 0.123 : tanuki ? 0.183 : 0.126) * nw,
				true,
			);
		} else
			ink.oval(
				[
					sign * nw * (boar ? 0.432 : 0.52),
					ny,
					nz + nw * (boar ? 0.34 : 0.559),
				],
				nw * (retriever ? 0.225 : boar ? 0.184 : 0.208),
				nh * (retriever ? 0.205 : boar ? 0.254 : 0.175),
				nw * (boar ? 0.043 : 0.081),
				0,
				boar ? 18 : 8,
				undefined,
				boar ? (0.304 * nw) / nh : 0,
			);
		ink.stroke(
			buildLipArc(ctx, sign, smile),
			pen * (retriever ? 1.035 : bigCat ? 1.16 : 1),
		);
	}
	const nasal = nose.finish();
	if (bigCat || hoof || boar || wildDog || little) addLeatherTexture(nasal, nw);
	const pieces = [nasal, ink.finish()];
	if (boar && s.age > 0.42) pieces.push(buildBoarTusks(ctx));
	if (s.cat) pieces.push(...buildCatMouth(line, h));
	if (s.coat.whiskers > 0.4) pieces.push(...buildWhiskers(ctx));
	return pieces;
}

/** Precompute a narrow, curved line where the lids meet. Intersect each
 * point with the actual cheek before applying the head transform. */
export function eyelids(a: MadeAnimal) {
	const ray = surfaceOf(a);
	const indices = Array.from(new Set(a.eye));
	const h = a.shoulderHeight;
	const rest = a.at.slice(),
		uv = a.uv.slice();
	const follow = a.settled.cat ? catFacialMotion(a, rest) : undefined;
	const fur = a.pieces.find((p) => p.name === "guard_hairs")?.at;
	const groomed = a.settled.cat ? fur?.slice() : undefined;
	const followFur = groomed ? catFacialMotion(a, groomed, fur) : undefined;
	const ink = a.pieces.find((p) => p.name === "muzzle")?.at;
	const whiskers = a.settled.cat
		? a.pieces.find((p) => p.name === "vibrissae")?.at
		: undefined;
	const swept = whiskers?.slice();
	const mouth = a.pieces.find((p) => p.name === "mouth")?.at;
	const open = mouth?.slice();
	const tongue = a.pieces.find((p) => p.name === "tongue")?.at;
	const raised = tongue?.slice();
	const lip = mouth?.map((v, i) => {
		if (i % 3 !== 2) return v;
		return ray(v - 0.076 * h, mouth[i - 1]!, 0, mouth[i - 2]!)[2] + 0.009 * h;
	});
	let adjusted = ink;
	let lastSmile = 0;
	const s = a.settled;
	const species = s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species;
	const eyeAngle =
		woodlandEyeAngle(species) ??
		(a.family === "ungulate" ? 1.1 : s.cat ? 0.21 : 0.46);
	const lids = indices.map((i) => {
		const x = a.anat[5 * i]!,
			y = a.anat[5 * i + 1]!,
			side = a.anat[5 * i + 4]!;
		const j = side > 0 ? BONE_INDEX.eye_l : BONE_INDEX.eye_r;
		const mid = a.rest.head[3 * j + 1]!;
		const angle = side * eyeAngle;
		const dx = Math.sin(angle),
			dz = Math.cos(angle);
		const height =
			mid +
			h *
				((0.008 + 0.011 * (a.settled.cat?.eyeTilt ?? 0)) * x -
					(a.settled.cat ? 0.008 : 0.014) * (1 - x * x) +
					0.0048 * y);
		const [px, py, pz] = ray(
			a.at[i * 3 + 2]! - 0.07 * h * dz,
			height,
			angle,
			a.at[i * 3]! - 0.07 * h * dx,
		);
		// Move the iris without dragging the lid rim across the face.
		const inner = Math.max(0, 1 - a.anat[5 * i + 2]! ** 2);
		return {
			i,
			px: px + 0.003 * h * dx,
			py,
			pz: pz + 0.003 * h * dz,
			side,
			x,
			inner,
		};
	});
	return {
		at: rest,
		uv,
		detail(points: Float32Array) {
			if (points === fur && groomed) return groomed;
			if (points === whiskers && swept) return swept;
			if (points === mouth && open) return open;
			if (points === tongue && raised) return raised;
			return points === ink && adjusted ? adjusted : points;
		},
		close(
			blink: number,
			gaze?: readonly [number, number],
			expression?: MotionFrame["expression"],
			cat?: MotionFrame["cat"],
		) {
			if (whiskers && swept) {
				// Seven rings of five points per whisker. Rotate the shaft
				// around its planted base, retaining its individual curvature.
				const angle = 0.79 * (cat?.whiskers ?? 0);
				const cs = Math.cos(angle),
					sn = Math.sin(angle);
				for (let i = 0; i < whiskers.length; i += 3) {
					const root = i - (i % 105) + (i % 15);
					const side = Math.sign(whiskers[root]!);
					const dx = whiskers[i]! - whiskers[root]!,
						dz = whiskers[i + 2]! - whiskers[root + 2]!;
					swept[i] = whiskers[root]! + cs * dx - side * sn * dz;
					swept[i + 2] = whiskers[root + 2]! + side * sn * dx + cs * dz;
				}
			}
			if (open && mouth && lip) {
				const opening = cat?.mouth ?? 0;
				for (let i = 0; i < open.length; i += 3) {
					open[i] = mouth[i]! * (0.82 + 0.18 * opening);
					open[i + 1] =
						mouth[1]! + (mouth[i + 1]! - mouth[1]! - 0.008 * h) * opening;
					open[i + 2] =
						mouth[i + 2]! +
						(lip[i + 2]! - mouth[i + 2]!) * Math.min(1, opening * 5);
				}
				if (!opening) open.set(mouth);
				if (tongue && raised) {
					const show = MathUtils.smoothstep(opening, 0.39, 0.92);
					for (let j = 0; j < tongue.length; j += 3) {
						raised[j + 1] = tongue[j + 1]! - 0.008 * h * opening;
						raised[j + 2] = tongue[j + 2]! + 0.052 * h * show;
					}
				}
			}
			// Reproject the stroke only on a change of expression. Its ends
			// would otherwise float away from narrow muzzles when lowered.
			const smile = expression?.smile ?? 0;
			if (ink && smile !== lastSmile) {
				adjusted =
					smile === 0
						? ink
						: muzzleDetails(a, smile).find((p) => p.name === "muzzle")!.at;
				lastSmile = smile;
			}
			const shut = MathUtils.clamp(blink, 0, 1);
			const left = shut + (1 - shut) * (cat?.left ?? 0);
			const right = shut + (1 - shut) * (cat?.right ?? 0);
			follow?.(left, right, cat?.mouth ?? 0);
			followFur?.(left, right, cat?.mouth ?? 0);
			const dilation = a.settled.cat ? 0.32 * (cat?.dilation ?? 0) : 0;
			// On closure sample the ink at the edge of the eye. The coat and
			// the other actors' shared atlas coordinates are never modified.
			const horizontal =
				MathUtils.clamp(gaze?.[0] ?? cat?.gazeX ?? 0, -1, 1) * 0.014;
			const vertical =
				MathUtils.clamp(gaze?.[1] ?? cat?.gazeY ?? 0, -1, 1) * 0.009;
			for (const { i, px, py, pz, side, x, inner } of lids) {
				const squint = expression
					? MathUtils.clamp(expression.squint - expression.slant * x, 0, 0.71)
					: 0;
				const closing = side > 0 ? left : right;
				const t = closing + (1 - closing) * squint;
				const fade = a.settled.cat
					? MathUtils.smoothstep(t, 0.75, 0.98)
					: Math.max(0, (shut - 0.54) / 0.46);
				const q = 3 * i,
					u = 2 * i;
				rest[q] = a.at[q]! * (1 - t) + px * t;
				rest[q + 1] = a.at[q + 1]! * (1 - t) + py * t;
				rest[q + 2] = a.at[q + 2]! * (1 - t) + pz * t;
				uv[u] =
					(a.uv[u]! +
						(0.919 - a.uv[u]!) * inner * dilation -
						horizontal * inner * side) *
						(1 - fade) +
					0.919 * fade;
				const centre = side > 0 ? 0.074 : 0.192;
				const clip = a.settled.cat
					? t * inner * (centre - 0.008 - a.uv[u + 1]!)
					: 0;
				uv[u + 1] =
					(a.uv[u + 1]! + clip - vertical * inner) * (1 - fade) +
					((side > 0 ? 0.074 : 0.192) + (a.settled.cat ? 0.0505 : 0.045)) *
						fade;
			}
		},
	};
}
