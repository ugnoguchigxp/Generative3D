import { solarPanel } from "./solar";
import { Kit, pi, circle, radial, sample, skin } from "./kit";
import { blanket, pipe } from "./exterior";
import type { V } from "../vector";

// Hayabusa starts folded. The ion engine face points to +z.
export function probe(k: Kit, r: number, h: number, seed: number) {
	const x = 0.57 * r,
		z = 0.91 * r,
		base = 0.148 * h,
		top = 0.743 * h;
	sampler(k, r, h);
	k.rim("satin", r * 0.53, 0, h * 0.042, r * 0.054);
	k.rim("brass", r * 0.52, h * 0.094, h * 0.034, r * 0.042);
	k.box("brass", [-x, base, -z], [x, top, z], 0.026 * r);
	if (k.detail) {
		for (let j = 0; j < 3; j++) {
			const u = (2 * x) / 3;
			blanket(
				k,
				[-x + u * j, base, z],
				[u, 0, 0],
				[0, top - base, 0],
				r * 0.012,
				seed + j,
			);
			blanket(
				k,
				[x - u * j, base, -z],
				[-u, 0, 0],
				[0, top - base, 0],
				r * 0.019,
				seed + 17 + j,
			);
		}
		blanket(
			k,
			[-x, top, z],
			[2 * x, 0, 0],
			[0, 0, -2 * z],
			r * 0.017,
			seed + 42,
		);
	}
	for (const s of [-1, 1]) array(k, r, h, s);
	drive(k, r, h);
	instruments(k, r, h, seed);
	dish(k, r, h);
}
// Two leaves fold back on one another. Their working surfaces face +Y when open.
function array(k: Kit, r: number, h: number, s: number) {
	const name = s < 0 ? "solar-left" : "solar-right",
		len = h * 0.653,
		start = h * 0.123,
		hub = 0.643 * r * s;
	if (k.detail) {
		// Leave space between the outer blanket and the folded wings.
		for (let j = 0; j < 4; j++) {
			const u = (j - 2) * 0.425 * r;
			k.box(
				j % 2 ? "foil" : "gold",
				[s * 0.57 * r, h * 0.184, u],
				[s * 0.585 * r, h * 0.714, u + 0.418 * r],
			);
			for (const level of [0.226, 0.658])
				k.rod(
					"satin",
					[s * 0.582 * r, level * h, u + 0.04 * r],
					[s * 0.593 * r, level * h, u + 0.04 * r],
					0.049 * r,
				);
		}
		pipe(
			k,
			"brass",
			[
				[s * 0.592 * r, 0.192 * h, -0.71 * r],
				[s * 0.592 * r, 0.281 * h, -0.53 * r],
				[s * 0.592 * r, 0.281 * h, 0.528 * r],
				[s * 0.592 * r, 0.563 * h, 0.73 * r],
			],
			0.012 * r,
			2,
		);
		for (const t of [-0.475, 0.475])
			k.box(
				"tile",
				[s * 0.574 * r, h * 0.485, (t - 0.095) * r],
				[s * 0.597 * r, h * 0.574, (t + 0.095) * r],
			);
	}
	for (const z of [-0.814 * r, 0.814 * r]) {
		k.rod("bright", [0.54 * r * s, start, z], [hub, start, z], r * 0.07);
		k.rod(
			"tile",
			[hub, start, z - 0.056 * r],
			[hub, start, z + 0.056 * r],
			r * 0.08,
		);
	}
	for (const outer of [false, true]) {
		const wing = new Kit(k.detail);
		const dir = outer ? 1 : -1,
			sign = dir * s,
			x = 0.034 * r * sign;
		const at = (dy: number, z: number, depth = 0): V => [
			x + depth * sign * r,
			(dy - (outer ? 1 : 0)) * len,
			z * r,
		];
		const face = {
			columns: [k.detail === 2 ? 24 : 10, 0.014, 0],
			rows: [k.detail === 2 ? 12 : 5, 0.015, 0.003],
			cell: (i: number, j: number) =>
				(j * 7 + i * 19 + i * j) % 11 ? "cell" : "solar",
		} as const;
		solarPanel(
			wing,
			"black",
			at(0.009, -0.876, -0.028),
			at(0.991, 0.876),
			0,
			sign === 1 ? face : null,
			sign === -1 ? face : null,
		);
		for (const z of [-0.876, 0.876]) {
			wing.rod("seam", at(0.008, z, -0.015), at(0.992, z, -0.015), 0.03 * r);
			if (k.detail)
				for (const f of [0.17, 0.48, 0.83])
					wing.rod(
						"bright",
						at(f, z, -0.015),
						at(f + 0.046, z, -0.015),
						0.042 * r,
					);
		}
		for (const y of [0.012, 0.988]) {
			wing.rod("satin", at(y, -0.879, -0.017), at(y, 0.879, -0.017), r * 0.025);
			if (!outer)
				for (const z of [-0.79, 0, 0.79])
					wing.rod(
						"bright",
						at(y, z - 0.07, -0.034),
						at(y, z + 0.07, -0.034),
						r * 0.054,
					);
		}
		if (outer && k.detail)
			for (const y of [0.23, 0.78])
				for (const z of [-0.54, -0.18, 0.18, 0.54]) {
					wing.box(
						"dark",
						at(y - 0.03, z - 0.057, 0.001),
						at(y + 0.03, z + 0.057, 0.006),
					);
					wing.rod("bright", at(y, z, 0.004), at(y, z, 0.015), r * 0.055);
					wing.rod("black", at(y, z, 0.014), at(y, z, 0.018), r * 0.031);
				}
		k.put(
			outer ? name + "-tip" : name,
			wing.surfaces(),
			outer ? [0, len, 0] : [hub, start, 0],
			0,
			{ hinge: [0, 0, 1], turn: s * pi * (outer ? 1 : -0.5), follow: outer },
			undefined,
			outer ? name : null,
		);
	}
}
function sampler(k: Kit, r: number, h: number) {
	// The sleeves nest in the adapter. The lower lip unfolds after spacecraft release.
	k.rim("dark", r * 0.497, 0, h * 0.148, r * 0.164);
	const stroke = h * 0.163;
	for (let i = 0; i < 3; i++) {
		const tube = new Kit(k.detail),
			outer = (0.155 - 0.031 * i) * r;
		const bottom = h * (0.028 - 0.012 * i),
			top = bottom + 0.187 * h;
		tube.rim("satin", outer, bottom, top - bottom, 0.014 * r);
		tube.rim("bright", outer + 0.009 * r, bottom, 0.016 * h, r * 0.025);
		if (k.detail)
			for (let j = 1; j <= 8; j++)
				tube.rim(
					"dark",
					outer + 0.002 * r,
					bottom + h * (0.02 + j * 0.018),
					h * 0.003,
					0.005 * r,
				);
		if (i === 2)
			tube.rim("gold", outer + 0.014 * r, bottom, h * 0.009, r * 0.022);
		if (i === 0) k.put("sampler-base", tube.surfaces());
		else
			k.put(
				i === 1 ? "horn" : "horn-tip",
				tube.surfaces(),
				[0, 0, 0],
				0,
				{ slide: [0, -stroke, 0], follow: i === 2 },
				undefined,
				i === 1 ? null : "horn",
			);
	}
}
function drive(k: Kit, r: number, h: number) {
	if (k.detail === 2) {
		for (const s of [-1, 1]) {
			k.box(
				"tile",
				[s * r * 0.428, h * 0.178, r * 0.93],
				[s * r * 0.471, h * 0.695, r * 0.991],
			);
			k.box(
				"tile",
				[s * r * 0.39, h * 0.182, r * 0.94],
				[s * r * 0.496, h * 0.237, r * 1.01],
			);
			const lead = (x: number, y: number, z: number): V => [
				s * r * x,
				h * y,
				r * z,
			];
			pipe(
				k,
				"satin",
				[
					lead(0.424, 0.633, 0.962),
					lead(0.225, 0.633, 1.016),
					lead(0.225, 0.58, 1.069),
				],
				r * 0.044,
				1,
			);
			pipe(
				k,
				"brass",
				[
					lead(0.445, 0.28, 1.007),
					lead(0.456, 0.244, 1.025),
					lead(0.302, 0.243, 1.082),
					lead(0.188, 0.305, 1.111),
				],
				r * 0.021,
				1,
			);
			pipe(
				k,
				"tile",
				[
					lead(0.518, 0.707, 0.992),
					lead(0.524, 0.735, 0.775),
					lead(0.452, 0.784, 0.678),
				],
				r * 0.023,
			);
		}
		k.box(
			"dark",
			[-0.334 * r, 0.612 * h, 0.95 * r],
			[0.335 * r, 0.683 * h, 0.981 * r],
		);
		for (let j = 0; j < 6; j++) {
			const t = (j + 0.5) * 0.105 - 0.318;
			k.box(
				"satin",
				[t * r, 0.628 * h, 0.98 * r],
				[(t + 0.072) * r, 0.669 * h, 1.013 * r],
			);
		}
	}
	k.box(
		"satin",
		[-0.495 * r, 0.218 * h, 0.914 * r],
		[0.495 * r, 0.675 * h, 0.956 * r],
	);
	k.box(
		"black",
		[-0.37 * r, 0.264 * h, 0.94 * r],
		[0.37 * r, 0.585 * h, 1.13 * r],
		r * 0.031,
	);
	k.box(
		"steel",
		[-0.359 * r, 0.277 * h, 1.116 * r],
		[0.359 * r, 0.577 * h, 1.152 * r],
		r * 0.015,
	);
	k.box(
		"dark",
		[-0.318 * r, 0.292 * h, 1.147 * r],
		[0.318 * r, 0.56 * h, 1.155 * r],
	);
	for (const s of [-1, 1])
		for (const t of [-1, 1]) {
			const x = s * 0.164 * r,
				y = (0.427 + t * 0.074) * h;
			for (const [fraction, diameter, paint] of [
				[1.15, 0.257, "bright"],
				[1.179, 0.215, "satin"],
				[1.194, 0.173, "black"],
			] as const) {
				const d = diameter * r;
				k.rod(paint, [x, y, fraction * r], [x, y, (fraction + 0.032) * r], d);
			}
			if (k.detail === 2)
				for (const a of circle(8)) {
					const u = x + 0.112 * r * Math.sin(a),
						v = y + 0.112 * r * Math.cos(a);
					k.rod("dark", [u, v, 1.18 * r], [u, v, 1.185 * r], 0.011 * r);
				}
		}
	if (!k.detail) return;
	for (const s of [-1, 1]) {
		k.box(
			"dark",
			[r * s * 0.327, 0.46 * h, 0.973 * r],
			[s * 0.466 * r, 0.494 * h, 1.086 * r],
		);
		pipe(
			k,
			"bright",
			[
				[0.5 * s * r, 0.217 * h, 0.99 * r],
				[s * 0.403 * r, 0.217 * h, 1.093 * r],
				[s * 0.375 * r, 0.34 * h, 1.12 * r],
			],
			0.02 * r,
			1,
		);
	}
}
function instruments(k: Kit, r: number, h: number, seed: number) {
	const point = (x: number, y: number, z: number): V => [x * r, y * h, -z * r];
	k.box(
		"brass",
		point(-0.414, 0.263, 0.93),
		point(0.414, 0.605, 1.04),
		0.014 * r,
	);
	if (k.detail)
		blanket(
			k,
			point(0.42, 0.263, 1.042),
			[-0.84 * r, 0, 0],
			[0, 0.342 * h, 0],
			r * 0.014,
			seed + 15,
		);
	// Return capsule and its retaining collar.
	k.rod("dark", point(0, 0.397, 1.019), point(0, 0.397, 1.075), 0.591 * r);
	const capsule = new Kit(k.detail),
		local = (z: number): V => [0, 0, (1.075 - z) * r];
	for (const [offset, d, paint] of [
		[1.075, 0.552, "brass"],
		[1.096, 0.514, "gold"],
	] as const)
		capsule.rod(paint, local(offset), local(offset + 0.056), d * r);
	for (let i = 0; i < 9; i++) {
		const sag = (u: number) => 0.25 * Math.sqrt(Math.max(0.002, 1 - u * u));
		const u = i / 9,
			v = (i + 1) / 9;
		capsule.rod(
			"foil",
			local(1.15 + u * 0.114),
			local(1.15 + v * 0.114),
			r * sag(u) * 2,
			r * sag(v) * 2,
		);
	}
	k.put("capsule", capsule.surfaces(), point(0, 0.397, 1.075), 0, {
		slide: [0, 0, -1.65 * r],
	});
	k.box("gold", point(-0.17, 0.555, 1.017), point(0.205, 0.694, 1.127));
	k.box("black", point(-0.112, 0.579, 1.126), point(0.128, 0.668, 1.158));
	k.rod(
		"glass",
		point(0.01, 0.623, 1.156),
		point(0.01, 0.623, 1.18),
		r * 0.102,
	);
	for (const s of [-1, 1]) {
		for (const f of [0.24, 0.485, 0.686])
			k.box(
				"pearl",
				point(s * 0.37, f, 0.967),
				point(s * 0.478, f + 0.045, 1.06),
			);
		if (k.detail)
			pipe(
				k,
				"gold",
				[
					point(s * 0.427, 0.183, 0.967),
					point(s * 0.465, 0.394, 1.061),
					point(s * 0.323, 0.522, 1.065),
				],
				r * 0.027,
				2,
			);
	}
}
function dish(k: Kit, r: number, h: number) {
	const radius = r * 0.914;
	const bowl = sample(k.detail === 2 ? 16 : 7, (t) => [
		radius * t,
		h * (0.771 + 0.107 * t * t),
	]);
	// The inside looks up, the back down.
	skin(k.get("white"), bowl, 0, 2 * pi, k.sides, true);
	skin(
		k.get("ivory"),
		bowl.map(([x, y]) => [x, y - 0.008 * h]),
		0,
		2 * pi,
		k.sides,
	);
	k.rim("pearl", radius, 0.87 * h, 0.009 * h, 0.013 * r);
	k.can("brass", 0.175 * r, 0.738 * h, 0.772 * h);
	for (const a of circle(3, pi)) {
		k.rod(
			"gold",
			radial(0.793 * r, a, 0.85 * h),
			radial(0.062 * r, a, 0.986 * h),
			0.025 * r,
		);
		k.rod(
			"satin",
			radial(0.468 * r, a, 0.738 * h),
			radial(0.583 * r, a, 0.804 * h),
			0.036 * r,
		);
	}
	k.can("tile", 0.084 * r, 0.956 * h, h);
	k.rim("gold", 0.091 * r, 0.978 * h, 0.014 * h, 0.018 * r);
	for (const s of [-1, 1]) {
		const x = s * 0.509 * r,
			z = r * 0.793;
		k.rod("bright", [x, 0.724 * h, z], [x, 0.775 * h, z], r * 0.071);
		k.rod("satin", [x, 0.766 * h, z], [x, 0.806 * h, z], r * 0.043, r * 0.132);
		k.rod("black", [x, 0.806 * h, z], [x, 0.807 * h, z], r * 0.113);
	}
	if (k.detail === 2)
		for (const a of circle(15)) {
			for (let i = 2; i < 8; i++) {
				const u = i / 8,
					v = (i + 1) / 8;
				k.rod(
					"blanket",
					radial(radius * u, a, h * (0.763 + 0.107 * u * u)),
					radial(radius * v, a, h * (0.763 + 0.107 * v * v)),
					r * 0.008,
				);
			}
		}
}
