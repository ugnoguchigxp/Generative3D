import { finishShell } from "./finish";
import { plate, type Flat, type V } from "../solid";
import { heatShield, plating, pipe, noseTiles, sheetNormals } from "./exterior";
import { cabin, cargo, gear, radiator, wingPanels } from "./orbiter";
import { corner, face, four } from "../solid/pieces";
import { cap } from "./heads";
import { circle, Kit, pi, quad, radial, skin, tau, type Paint } from "./kit";
import { engines, nozzle } from "./stages";
import type { Part } from "./types";

export function ship(k: Kit, p: Part, r: number, h: number, seed: number) {
	const shoulder = 0.664 * h;
	const profile = cap(k, r, h, shoulder);

	// The nose and its steel skin meet along a shared row, including the apex.
	const split = profile.length - Math.ceil(profile.length * 0.31);
	skin(
		k.get("steel"),
		profile.slice(0, split + 1),
		-pi / 2,
		pi / 2,
		k.sides / 2,
	);
	skin(k.get("tile"), profile.slice(split), -pi / 2, pi / 2, k.sides / 2);
	skin(k.get("tile"), profile, pi / 2, 1.5 * pi, k.sides / 2);
	plating(k, r, shoulder, seed, true);
	heatShield(k, r, shoulder, seed, p.wear);
	finishShell(k, p, r, shoulder, seed);
	if (k.detail) {
		if (k.detail === 2) {
			for (let i = 2; i < split; i += 2) {
				const [x, y] = profile[i]!,
					[u, v] = profile[i + 1]!;
				const bevel = 0.005 * r;
				skin(
					k.get("dark"),
					[
						[x * 1.003, y],
						[x * 1.003 + (bevel * (u - x)) / (v - y), y + bevel],
					],
					-pi / 2,
					pi / 2,
					k.sides / 2,
				);
				if (i % 4 === 2) {
					skin(
						k.get("alloy"),
						profile
							.slice(i, Math.min(split, i + 2) + 1)
							.map(([rho, t]) => [rho * 1.002, t]),
						-pi / 2,
						pi / 2,
						k.sides / 2,
					);
				}
				for (const a of [-0.725, 0, 0.725]) {
					skin(
						k.get("seam"),
						profile
							.slice(i, Math.min(split, i + 2) + 1)
							.map(([rho, t]) => [rho * 1.005, t]),
						a,
						a + 0.004,
						1,
					);
				}
			}
			noseTiles(k, profile.slice(split), seed);
			sheetNormals(k, seed, r);
			for (const a of [-0.25, 0, 0.25]) {
				const [x, y] = profile[5]!;
				for (let i = 0; i < 3; i++)
					k.patch(
						"tile",
						x * 1.018,
						a - 0.03,
						a + 0.03,
						y - 0.1 * r + i * 0.046 * r,
						y - 0.075 * r + i * 0.046 * r,
					);
			}
		}
		for (const a of [-1.32, 1.32]) {
			pipe(
				k,
				"steel",
				[
					radial(0.986 * r, a, 0.054 * h),
					radial(1.013 * r, a, 0.093 * h),
					radial(1.013 * r, a, 0.634 * h),
					radial(0.979 * r, a, 0.658 * h),
				],
				0.049 * r,
				12,
			);
		}
		if (k.detail === 2)
			for (const a of [-0.42, 0.18, 0.816]) {
				for (const y of [0.206, 0.613]) {
					k.patch(
						"dark",
						r * 1.008,
						a - 0.064,
						a + 0.064,
						(y - 0.007) * h,
						(y + 0.008) * h,
					);
					k.patch(
						"satin",
						r * 1.012,
						a - 0.056,
						a + 0.056,
						(y - 0.006) * h,
						(y + 0.007) * h,
					);
				}
			}
	}
	k.can("dark", r, 0, 0.045 * r);
	k.rim("bright", r * 1.006, 0, 0.036 * r);
	engines(k, p.engines ?? 6, r, p.bell ?? r * 0.56);
	for (const front of [false, true])
		for (const s of [-1, 1]) {
			const wing = new Kit(k.detail);
			const width = (front ? 0.964 : 0.935) * r,
				len = h * (front ? 0.193 : 0.296);
			const path: Flat[] = [
				[0, 0],
				[width * 0.96, 0.069 * len],
				[width, 0.312 * len],
				[width * 0.45, 0.866 * len],
				[0, len],
			];
			const mirrored = path.map(([x, y]): Flat => [x * s, y]);
			plate(wing.get("satin"), mirrored, "z", [-0.046 * r, 0.046 * r]);
			plate(wing.get("tile"), mirrored, "z", [-0.062 * r, -0.045 * r]);
			for (let i = 1; i < path.length; i++) {
				const [x, y] = mirrored[i - 1]!,
					[u, v] = mirrored[i]!;
				wing.rod("tile", [x, y, 0], [u, v, 0], 0.101 * r);
			}
			wing.rod("dark", [0, 0, 0], [0, len, 0], 0.108 * r);
			for (const f of [0.16, 0.72])
				wing.rod("bright", [0, len * f, 0], [0, len * (f + 0.09), 0], 0.14 * r);
			if (k.detail) {
				for (const [v, w] of [
					[0.15, 0.962],
					[0.28, 0.957],
					[0.41, 0.87],
					[0.55, 0.736],
					[0.69, 0.579],
					[0.82, 0.45],
				] as const)
					wing.rod(
						"dark",
						[0, len * v, r * 0.046],
						[s * width * w, len * v, r * 0.046],
						0.009 * r,
					);
			}
			const x = front ? 0.839 : 0.953;
			const y = h * (front ? 0.702 : 0.018);
			if (front)
				k.rod(
					"steel",
					[s * r * x, y, 0.243 * r],
					[s * r * x, y + len, 0.243 * r],
					0.123 * r,
				);
			k.put(
				(front ? "forward" : "aft") + (s > 0 ? "-right" : "-left"),
				wing.surfaces(),
				[x * s * r, y, front ? 0.243 * r : 0],
				0,
				{ hinge: [0, 1, 0], turn: -s * 1.17 },
			);
		}
}

export function tank(k: Kit, r: number, h: number) {
	const main = 0.736 * h;
	k.lathe("rust", [
		[0, 0],
		[r * 0.57, 0.009 * h],
		[r * 0.94, 0.036 * h],
		[r, 0.065 * h],
		[r, main],
	]);
	skin(k.get("foam"), cap(k, r, h, main).slice(1), 0, tau, k.sides);
	k.rim("rust", 1.006 * r, 0.598 * h, h * 0.108);
	for (const f of [0.065, 0.125, 0.327, 0.518, 0.599, 0.705])
		k.rim("copper", r * 1.007, h * f, h * 0.003);
	if (k.detail)
		for (const a of circle(76))
			k.rod(
				"foam",
				radial(r, a, h * 0.599),
				radial(r, a, h * 0.704),
				r * 0.026,
			);
	for (const a of [0.41, 2.11]) {
		k.rod(
			"pearl",
			radial(1.051 * r, a, 0.045 * h),
			radial(1.051 * r, a, 0.732 * h),
			0.056 * r,
		);
		k.rod(
			"pearl",
			radial(1.051 * r, a, 0.732 * h),
			radial(0.91 * r, a, 0.775 * h),
			0.055 * r,
		);
		for (let i = 1; i < 13; i++)
			k.rod(
				"satin",
				radial(0.98 * r, a, (h * i) / 17),
				radial(1.08 * r, a, (h * i) / 17),
				0.058 * r,
			);
	}
}

// Elliptic fuselage stations. z points towards the rudder, y to the nose.
type Station = readonly [y: number, width: number, depth: number, z: number];
function bulkhead(k: Kit, [y, w, d, z]: Station, x = 0) {
	const out = k.get("tile");
	const normal: V = [0, -1, 0];
	const middle = corner(out, [x, y, z], normal);
	const rim = circle(k.sides).map((a) =>
		corner(out, [x + w * Math.sin(a), y, z + d * Math.cos(a)], normal),
	);
	for (const [i, v] of rim.entries())
		face(out, middle, v, rim[(i + 1) % rim.length]!);
}
function loft(
	k: Kit,
	paint: Paint,
	sections: Station[],
	start: number,
	end: number,
	x = 0,
) {
	const out = k.get(paint),
		n = Math.ceil(((end - start) * k.sides) / tau);
	const rows = sections.map(([y, w, d, z], i) => {
		const [a, b, c, e] = sections[Math.max(0, i - 1)]!,
			[u, v, t, f] = sections[Math.min(sections.length - 1, i + 1)]!;
		return Array.from({ length: n + 1 }, (_, j) => {
			const angle = start + ((end - start) * j) / n,
				s = Math.sin(angle),
				q = Math.cos(angle);
			const nx = (d || 1) * s,
				nz = (w || 1) * q;
			return corner(
				out,
				[x + w * s, y, z + d * q],
				[nx, (nx * (b - v) * s + nz * ((c - t) * q + e - f)) / (u - a), nz],
			);
		});
	});
	for (let i = 1; i < rows.length; i++)
		for (let j = 1; j <= n; j++)
			four(
				out,
				rows[i - 1]![j - 1]!,
				rows[i - 1]![j]!,
				rows[i]![j]!,
				rows[i]![j - 1]!,
			);
}

function bay(k: Kit, r: number, h: number, seed: number) {
	const y = h * 0.232,
		z = h * 0.729,
		d = z - y;
	k.box("tile", [-0.852 * r, y, -0.48 * r], [0.852 * r, z, 0.021 * r]);
	k.box("pearl", [-0.83 * r, y, -0.039 * r], [0.83 * r, z, 0.025 * r]);
	for (const f of [y, z])
		k.rod("pearl", [0, f - 0.01 * r, 0], [0, f + 0.01 * r, 0], r * 1.98);
	for (const s of [-1, 1]) {
		k.rod("bright", [s * r * 0.82, y, 0], [s * r * 0.82, z, 0], 0.1 * r);
		const door = new Kit(k.detail);
		const a = Math.min(0, (s * pi) / 2),
			b = Math.max(0, (s * pi) / 2);
		const ring = (
			radius: number,
			from: number,
			to: number,
			paint: Paint,
			inside = false,
		) => {
			skin(
				door.get(paint),
				[
					[radius, from],
					[radius, to],
				],
				a,
				b,
				k.sides / 4,
				inside,
			);
		};
		ring(r, 0, d, "white");
		ring(r * 0.95, 0, d, "pearl", true);
		radiator(door, r, d, a, b);
		for (const end of [0, d])
			skin(
				door.get("dark"),
				[
					[0.95 * r, end],
					[r, end],
				],
				a,
				b,
				k.sides / 4,
				end === d,
			);
		for (const t of [a, b])
			quad(
				door.get("dark"),
				radial(0.95 * r, t, 0),
				radial(r, t, 0),
				radial(r, t, d),
				radial(0.95 * r, t, d),
				radial(1, t + ((t === a ? -1 : 1) * pi) / 2),
			);
		if (k.detail)
			for (let i = 1; i < 7; i++) {
				ring(1.003 * r, (d * i) / 7, (d * i) / 7 + 0.011 * r, "pearl");
				ring(0.944 * r, (d * i) / 7, (d * i) / 7 + 0.035 * r, "satin", true);
			}
		const surfaces = door.surfaces();
		for (const { shape } of surfaces)
			for (let i = 0; i < shape.position.length; i += 3)
				shape.position[i] = shape.position[i]! - s * r;
		k.put(s < 0 ? "door-left" : "door-right", surfaces, [s * r, y, 0], 0, {
			hinge: [0, 1, 0],
			turn: s * 2.38,
		});
	}
	cargo(k, r, y, d, seed);
}
export function orbiter(k: Kit, r: number, h: number, seed: number) {
	const hull: Station[] = [
		[h * 0.081, 1.19 * r, 0.88 * r, 0],
		[h * 0.175, 1.06 * r, 0.99 * r, 0],
		[h * 0.232, r, r, 0],
		[h * 0.729, r, r, 0],
		[h * 0.796, r * 0.974, r, 0],
		[h * 0.87, 0.886 * r, 0.858 * r, -0.074 * r],
		[h * 0.94, r * 0.633, 0.575 * r, -0.239 * r],
		[h * 0.959, r * 0.489, 0.393 * r, -0.313 * r],
		[h * 0.99, 0.26 * r, 0.113 * r, -0.39 * r],
		[h * 0.998, 0.109 * r, 0.062 * r, -0.39 * r],
		[h, 0, 0, -0.39 * r],
	];
	bulkhead(k, hull[0]!);
	loft(k, "tile", hull, pi / 2, 1.5 * pi);
	loft(k, "ivory", hull.slice(0, 3), -pi / 2, pi / 2);
	loft(k, "ivory", hull.slice(3, -3), -pi / 2, pi / 2);
	loft(k, "tile", hull.slice(-4), -pi / 2, pi / 2);
	bay(k, r, h, seed);
	gear(k, r, h);
	cabin(k, r, h);
	const cockpit: Station[] = [
		[0.735 * h, 0.66 * r, 0.29 * r, 0.61 * r],
		[0.787 * h, 0.746 * r, 0.41 * r, 0.805 * r],
		[0.835 * h, 0.72 * r, 0.436 * r, 0.814 * r],
		[0.874 * h, 0.637 * r, 0.412 * r, 0.671 * r],
		[0.907 * h, 0.486 * r, 0.316 * r, 0.389 * r],
		[0.924 * h, 0.365 * r, 0.227 * r, 0.157 * r],
	];
	loft(k, "white", cockpit.slice(0, 4), -pi * 0.77, pi * 0.77);
	loft(k, "tile", cockpit.slice(3, 5), -pi * 0.77, pi * 0.77);
	loft(k, "ivory", cockpit.slice(4), -pi * 0.77, pi * 0.77);
	for (const s of [-1, 1])
		for (let i = 0; i < 3; i++) {
			const v = (index: number, t: number): V => {
				const [y, w, d, z] = cockpit[index]!;
				const angle = (i + t) * 0.606;
				return [
					s * Math.sin(angle) * w * 1.023,
					y,
					z + d * Math.cos(angle) * 1.026,
				];
			};
			for (let j = 0; j < 4; j++) {
				const a = 0.07 + j * 0.215,
					b = a + 0.215;
				quad(k.get("glass"), v(3, a), v(3, b), v(4, b), v(4, a), [
					s * (i + 0.5) * 0.63,
					0.8,
					1 - i * 0.5,
				]);
			}
			k.rod("seam", v(3, 0), v(4, 0), 0.039 * r);
		}
	k.box(
		"seam",
		[-1.051 * r, 0.075 * h, -0.649 * r],
		[1.051 * r, 0.107 * h, 0.623 * r],
		0.08 * r,
	);
	const bells = nozzle(k, 0.368 * r, 0.097 * h);
	for (const [i, a] of circle(3).entries())
		k.put(
			"engine-" + (i + 1),
			bells,
			radial(0.493 * r, a),
			0,
			undefined,
			[0, 0, 0],
		);
	const small = nozzle(k, r * 0.184, h * 0.051);
	for (const s of [-1, 1]) {
		const wing: Flat[] = [
			[0.72, 0.112],
			[4.86, 0.139],
			[4.84, 0.204],
			[1.87, 0.448],
			[0.909, 0.675],
			[0.711, 0.72],
		];
		const edge = wing.map(([x, y]): Flat => [s * r * x, h * y]);
		plate(k.get("tile"), edge, "z", [-0.658 * r, -0.51 * r]);
		plate(
			k.get("ivory"),
			edge.map(([x, y]): Flat => [x * 0.977, y * 0.966]),
			"z",
			[-0.512 * r, -0.476 * r],
		);
		for (let j = 2; j < 5; j++) {
			const [x, y] = edge[j]!,
				[u, v] = edge[j + 1]!;
			k.rod("tile", [x, y, -0.556 * r], [u, v, -0.556 * r], 0.167 * r);
		}
		wingPanels(k, r, h, s);
		const x = s * 0.856 * r;
		const base: Station = [0.064 * h, 0.41 * r, 0.387 * r, 0.678 * r];
		bulkhead(k, base, x);
		loft(
			k,
			"ivory",
			[
				base,
				[0.126 * h, 0.457 * r, 0.394 * r, 0.722 * r],
				[0.204 * h, 0.344 * r, 0.291 * r, 0.718 * r],
				[0.316 * h, 0.088 * r, 0.084 * r, 0.628 * r],
				[0.33 * h, 0, 0, 0.61 * r],
			],
			0,
			tau,
			x,
		);
		k.rod(
			"tile",
			[x, 0.06 * h, 0.678 * r],
			[x, 0.081 * h, 0.678 * r],
			0.811 * r,
		);
		k.put("pod-" + (s > 0 ? "right" : "left"), small, [x, h * 0.024, 0.71 * r]);
	}
	const rudder: Flat[] = [
		[0.74 * r, 0.082 * h],
		[3.45 * r, 0.004 * h],
		[3.45 * r, 0.079 * h],
		[0.76 * r, 0.285 * h],
	];
	plate(k.get("tile"), rudder, "x", [-0.098 * r, 0.098 * r]);
	plate(
		k.get("ivory"),
		rudder.map(([z, y]): Flat => [z * 0.962, y * 0.918]),
		"x",
		[-0.112 * r, 0.112 * r],
	);
	k.rod("seam", [0, 0.078 * h, 0.962 * r], [0, 0.029 * h, 3.36 * r], 0.245 * r);
}
