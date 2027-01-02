import { finishShell } from "./finish";
import { plate, type V } from "../solid";
import { engineDress, plating, pipe } from "./exterior";
import {
	circle,
	Kit,
	pi,
	radial,
	tau,
	type Paint,
	type Profile,
	type Surface,
	skin,
	quad,
} from "./kit";
import type { Part } from "./types";

// From the open end up to the throat, then back down the inside.
export function nozzle(k: Kit, r: number, h: number): Surface[] {
	const b = new Kit(k.detail);
	b.lathe("dark", [
		[r, 0],
		[r * 0.83, h * 0.34],
		[r * 0.52, h * 0.66],
		[r * 0.32, h * 0.76],
		[r * 0.38, h * 0.92],
		[r * 0.21, h * 0.92],
		[r * 0.21, h * 0.75],
		[r * 0.44, h * 0.64],
		[r * 0.78, h * 0.33],
		[0.955 * r, 0],
		[r, 0],
	]);
	b.can("black", r * 0.31, h * 0.74, h * 0.87);
	b.can("steel", r * 0.45, h * 0.83, h, r * 0.53);
	b.rim("bright", r * 1.012, 0, h * 0.026, r * 0.066);
	b.rim("copper", r * 0.45, h * 0.8, h * 0.071, r * 0.16);
	if (k.detail)
		for (const v of [0.105, 0.2, 0.3])
			b.rim("satin", (1.014 - 0.5 * v) * r, h * v, h * 0.013, r * 0.035);
	engineDress(b, r, h);
	return b.surfaces();
}

export function engines(k: Kit, count: number, r: number, h: number) {
	if (!count) return;
	const emit = (list: V[], size: number) => {
		const shared = nozzle(k, r * size, h);
		for (const v of list)
			k.put("engine-" + ++number, shared, v, 0, undefined, [0, 0, 0]);
	};
	let number = 0;
	const ring = (n: number, rho: number, phase = 0) =>
		circle(n, phase).map((a) => radial(r * rho, a, -h));
	switch (count) {
		case 1:
			emit(ring(1, 0), 0.67);
			break;
		case 2:
			emit(ring(2, 0.505, pi / 2), 0.432);
			break;
		case 3:
			emit(ring(3, 0.54), 0.422);
			break;
		case 5:
			emit([...ring(1, 0), ...ring(4, 0.677, pi / 4)], 0.31);
			break;
		case 6:
			emit(ring(3, 0.283), 0.17);
			emit(ring(3, 0.63, pi / 3), 0.315);
			break;
		case 9:
			emit([...ring(1, 0), ...ring(8, 0.69)], 0.242);
			break;
		case 33:
			emit(
				[...ring(3, 0.157), ...ring(10, 0.456, pi / 10), ...ring(20, 0.792)],
				0.119,
			);
			break;
		default:
			emit(ring(count, 0.71), Math.min(0.26, 0.66 * Math.sin(pi / count)));
	}
}
function grids(k: Kit, n: number, r: number, y: number, extended: boolean) {
	const g = new Kit(k.detail);
	const w = 0.39 * r,
		h = 0.74 * r,
		t = 0.038 * r;
	for (const x of [-w, w]) g.box("dark", [x - t, 0, -t], [x + t, h, t]);
	for (const v of [0, h]) g.box("dark", [-w, v - t, -t], [w, v + t, t]);
	const lines = k.detail ? 9 : 5;
	for (let i = 1; i < lines; i++) {
		const a = w * ((2 * i) / lines - 1),
			b = (h * i) / lines;
		g.box("satin", [a - t * 0.24, 0, -t], [a + t * 0.24, h, t]);
		g.box("satin", [-w, b - t * 0.24, -t], [w, b + t * 0.24, t]);
	}
	g.rod("steel", [-w, 0, 0], [w, 0, 0], t * 3);
	const shared = g.surfaces();
	if (extended) {
		for (const surface of shared)
			for (const data of [surface.shape.position, surface.shape.normal]) {
				for (let i = 1; i < data.length; i += 3) {
					const v = data[i]!;
					data[i] = -data[i + 1]!;
					data[i + 1] = v;
				}
			}
	}
	for (const [i, a] of circle(n, pi / n).entries()) {
		k.put("grid-" + (i + 1), shared, radial(1.064 * r, a, y), a, {
			hinge: [1, 0, 0],
			turn: extended ? -1.24 : pi / 2,
		});
	}
}
function legs(k: Kit, r: number) {
	const leg = new Kit(k.detail);
	plate(
		leg.get("tile"),
		[
			[-0.42 * r, 0],
			[0.42 * r, 0],
			[0.066 * r, 5.8 * r],
			[-0.066 * r, 5.8 * r],
		],
		"z",
		[0, 0.095 * r],
	);
	for (const s of [-1, 1]) {
		leg.rod(
			"dark",
			[s * 0.44 * r, 0, 0],
			[s * 0.068 * r, 5.73 * r, 0.1 * r],
			0.105 * r,
		);
		leg.rod(
			"steel",
			[s * 0.39 * r, 0, 0.096 * r],
			[s * 0.04 * r, r * 2, 0.096 * r],
			0.041 * r,
		);
	}
	const pin: V = [0, 2.72 * r, 0.21 * r],
		end: V = [0, 5.35 * r, 0.21 * r];
	const axle = (kit: Kit, v: V) =>
		kit.rod(
			"satin",
			[-0.134 * r, v[1], v[2]],
			[0.134 * r, v[1], v[2]],
			0.197 * r,
		);
	axle(leg, end);
	leg.rod("dark", [0, end[1], 0.054 * r], end, 0.149 * r);
	leg.box(
		"tile",
		[-0.145 * r, 5.71 * r, -0.02 * r],
		[0.145 * r, 5.83 * r, 0.16 * r],
		0.016 * r,
	);
	const shared = leg.surfaces(),
		len = end[1] - pin[1];
	const sleeves = ["dark", "satin", "bright"].map((paint, i) => {
		const tube = new Kit(k.detail),
			radius = r * (0.092 - i * 0.022);
		tube.can(paint as Paint, radius, 0, len);
		tube.rim("tile", radius * 1.12, len - r * 0.084, r * 0.084, r * 0.02);
		if (!i) axle(tube, [0, 0, 0]);
		return tube.surfaces();
	});
	for (const [i, a] of circle(4, pi / 4).entries()) {
		const id = "leg-" + (i + 1);
		k.put(id, shared, radial(0.994 * r, a, r * 0.19), a, {
			hinge: [1, 0, 0],
			turn: 1.84,
		});
		k.rod(
			"tile",
			radial(0.985 * r, a, 2.91 * r),
			radial(1.204 * r, a, 2.91 * r),
			0.149 * r,
		);
		for (const [j, tube] of sleeves.entries())
			k.put(
				id + "-strut-" + (j + 1),
				tube,
				pin,
				0,
				{ follow: true, brace: { end, fraction: j / 2 } },
				undefined,
				id,
			);
	}
}
export function markings(k: Kit, r: number, y: number, end: number, n = 4) {
	for (const a of circle(n)) k.patch("tile", r * 1.007, a, a + pi / n, y, end);
}
function brace(k: Kit, r: number, y: number, end: number, slots: boolean) {
	const n = slots ? 32 : 16;
	for (const [i, a] of circle(n).entries()) {
		if (slots) {
			const b = a + pi / n,
				inner = 0.944 * r;
			k.patch("steel", r, a, b, y, end);
			skin(
				k.get("dark"),
				[
					[inner, y],
					[inner, end],
				],
				a,
				b,
				1,
				true,
			);
			for (const t of [a, b])
				quad(
					k.get("satin"),
					radial(inner, t, y),
					radial(r, t, y),
					radial(r, t, end),
					radial(inner, t, end),
					radial(1, t + ((t === a ? -1 : 1) * pi) / 2),
				);
		} else
			k.rod(
				"dark",
				radial(0.96 * r, a, i % 2 ? y : end),
				radial(0.96 * r, a + tau / n, i % 2 ? end : y),
				r * 0.069,
			);
	}
	k.rim("dark", r * 1.005, y, r * 0.09, r * 0.068);
	k.rim("steel", r * 1.005, end - r * 0.09, r * 0.09, r * 0.068);
}
function decorate(k: Kit, p: Part, r: number, h: number, seed: number) {
	const color = p.color ?? "ivory";
	const band = (paint: Paint, y: number, end: number) =>
		k.patch(paint, 1.003 * r, 0, tau, y * h, end * h);
	switch (p.style) {
		case "foam":
			// Colours meet on one cylinder. There is no second skin above it.
			{
				let y = 0;
				for (const [finish, end] of [
					[color, 0.061],
					["pearl", 0.084],
					["foam", 0.582],
					[color, 0.665],
					["pearl", 0.686],
					["foam", 0.921],
					[color, 0.965],
					["dark", 0.987],
					[color, 1],
				] as const) {
					k.patch(finish, r, 0, tau, y * h, end * h);
					y = end;
				}
			}
			for (const a of circle(2, 0.26)) {
				pipe(
					k,
					"white",
					[
						radial(r * 0.984, a, h * 0.035),
						radial(r * 1.02, a, h * 0.052),
						radial(r * 1.02, a, h * 0.955),
						radial(r * 0.985, a, h * 0.966),
					],
					0.063 * r,
					4,
				);
				if (k.detail)
					for (let j = 1; j < 14; j++)
						k.rod(
							"pearl",
							radial(r * 0.982, a, (h * j) / 14),
							radial(r * 1.062, a, (h * j) / 14),
							r * 0.059,
						);
			}
			break;
		case "falcon":
			band("tile", 0, 0.074);
			if (p.recess) band("tile", 0.866, 1);
			band("pearl", 0.666, 0.68);
			legs(k, r);
			break;
		case "saturn":
			band("tile", 0.18, 0.235);
			band("tile", 0.876, 0.912);
			markings(k, r, 0, 0.18 * h);
			markings(k, r, 0.912 * h, h, 8);
			if (h > 7 * r)
				for (const a of circle(4, pi / 4)) {
					const fin = new Kit(k.detail);
					plate(
						fin.get("pearl"),
						[
							[0, 0],
							[0.4 * r, 0],
							[0.36 * r, 0.25 * r],
							[0, 0.82 * r],
						],
						"x",
						[-0.022 * r, 0.022 * r],
					);
					k.put(
						"fin-" + k.children.length,
						fin.surfaces(),
						radial(0.997 * r, a),
						a,
					);
				}
			break;
		case "heavy": {
			plating(k, r, h, seed);
			for (const a of circle(4, 0.22)) {
				k.rod(
					"satin",
					radial(r, a, 0.03 * h),
					radial(r, a, 0.94 * h),
					0.088 * r,
				);
				if (k.detail)
					for (let j = 1; j < 22; j++)
						k.rod(
							"bright",
							radial(r * 0.96, a, (h * j) / 24),
							radial(r * 1.052, a, (h * j) / 24),
							r * 0.047,
						);
			}
			band("dark", 0, 0.036);
			for (const a of circle(4, pi / 4))
				k.rod(
					"steel",
					radial(r, a, 0),
					radial(r, a, 0.31 * h),
					r * 0.37,
					r * 0.055,
				);
			break;
		}
		case "wrapped":
			for (const j of [0.03, 0.085, 0.148, 0.741, 0.802, 0.937])
				k.rim("bamboo", r * 1.034, j * h, r * 0.27, 0.06 * r);
			return;
		case "truss":
		case "solid":
		case "striped":
			band("tile", 0.014, 0.07);
			band("tile", 0.877, 0.952);
			if (p.style !== "striped") {
				band("clay", 0.85, 0.87);
				markings(k, r, h * 0.736, h * 0.844, 6);
				markings(k, r, h * 0.07, h * 0.19, 4);
			}
			break;
		default:
			band("pearl", 0.04, 0.066);
			band("dark", 0.976, 1);
	}
	if (k.detail && p.style !== "heavy") {
		for (const j of [0.015, 0.206, 0.574, 0.669, 0.933])
			k.rim(
				color === "ivory" ? "pearl" : "satin",
				1.006 * r,
				h * j,
				Math.min(h * 0.005, 0.019 * r),
			);
		k.rod(
			"pearl",
			radial(r, 2.87, 0.05 * h),
			radial(r, 2.87, 0.94 * h),
			0.057 * r,
		);
	}
}
export function stage(k: Kit, p: Part, r: number, h: number, seed: number) {
	const recess = p.recess ?? 0;
	const open = (p.style === "truss" || p.style === "heavy") && recess > 0;
	const end = open ? h - recess : h;
	const profile: Profile = p.profile ?? [
		[r, 0],
		[r, end],
	];
	const top = profile.at(-1)![0];
	const shell: [number, number][] = [
		[0, 0],
		...profile.map(([x, y]): [number, number] => [x, y]),
	];
	if (recess && !open)
		shell.push([top * 0.959, end], [top * 0.959, h - recess], [0, h - recess]);
	else shell.push([0, end]);
	if (p.style === "foam" && !p.profile) {
		k.lathe(p.color ?? "ivory", shell.slice(0, 2));
		k.lathe(p.color ?? "ivory", shell.slice(2));
	} else k.lathe(p.color ?? "ivory", shell);
	if (!p.profile) decorate(k, p, r, end, seed);
	if (p.style === "truss")
		for (const a of circle(4, 0.88))
			k.patch("clay", 1.008 * r, a - 0.039, a + 0.039, 0.055 * end, 0.88 * end);
	finishShell(k, p, r, end, seed);
	if (open) brace(k, r, end, h, p.style === "heavy");
	if (recess)
		k.can(
			"dark",
			0.95 * top,
			h - recess - top * 0.008,
			h - recess + 0.006 * top,
		);
	if (p.engines) {
		k.rim("dark", r * 0.997, -0.012 * r, 0.042 * r, r * 0.21);
		k.can("satin", r * 0.88, -0.018 * r, 0.012 * r);
		engines(k, p.engines, r, p.bell ?? r * 0.9);
	}
	if (p.grids) grids(k, p.grids, r, end - r * 1.15, p.style === "heavy");
}
