import { plate, type Flat, type V } from "../solid";
import { about, add, cross, length, mix, scale, sub, unit } from "../vector";
import { corner, four } from "../solid/pieces";
import { Kit, circle, origin, pi, up } from "./kit";
import { solarPanel } from "./solar";
import { blanket } from "./exterior";

// The optical axis points to +Z. The two outer columns fold behind the backplane.
const center = 7.2;
const pitch = 1.32;
const column = (pitch * Math.sqrt(3)) / 2;
function primary(k: Kit) {
	const hex = (x: number, y: number, r: number) =>
		circle(6).map((a): Flat => [x + r * Math.cos(a), y + r * Math.sin(a)]);
	for (const q of [-2, -1, 0, 1, 2]) {
		const wing = Math.abs(q) === 2;
		const pivot: V = wing
			? [1.5 * column * Math.sign(q), center, -0.51]
			: [0, center, 0];
		if (wing) {
			const frame = new Kit(k.detail);
			frame.box("carbon", [-0.058, -1.5, -0.055], [0.058, 1.5, 0.055]);
			for (const y of [-1.28, 0, 1.28]) {
				frame.rod("alloy", [0, y - 0.1, 0], [0, y + 0.1, 0], 0.18);
				frame.rod("tile", origin, [Math.sign(q) * 0.56, y, 0.36], 0.14);
				k.rod(
					"graphite",
					[q * 0.54, center + y, -0.65],
					add(pivot, [0, y, 0]),
					0.14,
				);
			}
			k.put(q < 0 ? "wing-left" : "wing-right", frame.surfaces(), pivot, 0, {
				hinge: up,
				turn: (Math.sign(q) * pi) / 2,
			});
		}
		for (let row = -2; row <= 2; row++) {
			if (Math.abs(row + q) > 2 || (!q && !row)) continue;
			const x = column * q,
				y = pitch * (row + q / 2);
			const tile = new Kit(k.detail);
			plate(tile.get("tile"), hex(0, 0, 0.758), "z", [-0.25, -0.028]);
			plate(tile.get("brass"), hex(0, 0, 0.751), "z", [-0.029, -0.006]);
			plate(tile.get("gold"), hex(0, 0, 0.739), "z", [-0.007, 0]);
			// Tilt every facet towards the focus. Keep the rim and the rear of each tile parallel.
			tile.transform(([u, v, w]) => [u, v, w + (x * u + y * v) / 15.8]);
			for (const a of circle(3)) {
				const u = 0.42 * Math.sin(a),
					v = 0.42 * Math.cos(a);
				tile.rod("dark", [u, v, -0.14], [0, 0, -0.65], 0.085);
				if (k.detail) tile.rod("satin", [u, v, -0.17], [u, v, -0.36], 0.085);
			}
			tile.box("carbon", [-0.27, -0.24, -0.72], [0.27, 0.24, -0.54]);
			const at: V = [x, center + y, (x * x + y * y) / 31.6];
			k.put(
				"segment-" + (q + 3) + "-" + (row + 3),
				tile.surfaces(),
				sub(at, pivot),
				0,
				undefined,
				undefined,
				wing ? (q < 0 ? "wing-left" : "wing-right") : "backplane",
			);
		}
	}
}

function optics(k: Kit) {
	const frame = new Kit(k.detail);
	frame.box("black", [-1.37, -1.82, -1.93], [1.37, 1.82, -0.48], 0.16);
	for (const s of [-1, 1]) {
		for (const y of [-2.64, -1.32, 1.32, 2.64]) {
			frame.rod("tile", [0, y, -0.42], [1.24 * s, y * 0.75, -0.45], 0.18);
			frame.rod("graphite", [0, y, -0.42], [s, 0, -1.7], 0.19);
		}
		frame.rod("graphite", [s, -1.3, -1.37], [s * 0.5, -3.95, -0.46], 0.24);
		if (k.detail) {
			frame.box(
				"dark",
				[s * 0.07, -1.3, -2.02],
				[s * 1.16, 1.52, -1.89],
				0.045,
			);
			for (let i = 0; i < 12; i++)
				frame.box(
					"satin",
					[s * 0.15, i * 0.21 - 1.14, -2.04],
					[s * 1.06, i * 0.21 - 1.1, -2],
				);
		}
	}
	frame.rod("black", [0, 0, -0.57], [0, 0, 1.27], 1.29, 0.73);
	frame.rod("dark", [0, 0, 1.26], [0, 0, 1.34], 0.75);
	frame.rod("glass", [0, 0, 1.33], [0, 0, 1.36], 0.58);
	k.put("backplane", frame.surfaces(), [0, center, 0]);
	primary(k);

	const secondary = new Kit(k.detail);
	for (const a of circle(3)) {
		const x = Math.sin(a),
			y = Math.cos(a);
		const foot: V = [1.92 * x, y > 0 ? top[1] : pivot[1], pivot[2]],
			tip: V = [0.39 * x, 0.39 * y, 7.25];
		const heel: V = [foot[0], foot[1], -0.52];
		k.rod(
			"graphite",
			add(foot, [0, center, 0]),
			add(heel, [0, center, 0]),
			0.12,
		);
		k.rod(
			"graphite",
			add(heel, [0, center, 0]),
			[1.34 * x, center + 1.49 * y, -0.72],
			0.12,
		);
		if (y > 0) continue;
		secondary.rod("tile", foot, tip, 0.104);
		secondary.rod("dark", foot, add(foot, sub(tip, foot), 0.06), 0.18);
		if (k.detail)
			secondary.rod(
				"bright",
				add(foot, sub(tip, foot), 0.48),
				add(foot, sub(tip, foot), 0.5),
				0.124,
			);
	}
	secondary.rod("gold", [0, 0, 7.09], [0, 0, 7.14], 0.74);
	secondary.rod("carbon", [0, 0, 7.13], [0, 0, 7.47], 0.9, 0.67);
	secondary.rod("dark", [0, 0, 7.46], [0, 0, 7.55], 0.45);
	secondary.transform((p) => sub(p, pivot));
	k.put("secondary", secondary.surfaces(), add(pivot, [0, center, 0]));
	const strut = webbStrut(0);
	for (const [i, start] of strut.starts.entries()) {
		const tube = new Kit(k.detail);
		const d = 0.15 - i * 0.015;
		tube.rod("tile", origin, strut.sleeve, d);
		tube.rod("steel", origin, scale(strut.sleeve, 0.06), d + 0.019);
		k.put("strut-" + i, tube.surfaces(), add([0, center, 0], start));
	}
}

// Two legs rotate with the secondary mirror. The sliding upper brace
// spans the distance between the fixed top pin and the moving mirror.
const pivot: V = [0, -2.68, 0.29],
	top: V = [0, 3.41, 0.29];
const pin = sub([0, 0.39, 7.25], pivot);
const sleeveLength = length(sub(add(pivot, pin), top)) * 0.18;
export function webbStrut(angle: number) {
	const tip = add(pivot, about([1, 0, 0], angle, pin));
	const reach = sub(tip, top),
		direction = unit(reach);
	return {
		angle: -Math.atan2(reach[1], reach[2]),
		sleeve: scale(direction, sleeveLength),
		starts: Array.from({ length: 6 }, (_, i) =>
			add(top, direction, ((length(reach) - sleeveLength) * i) / 5),
		),
	};
}

const hinge = 2.45,
	waist = -0.85;
// Split the membrane at the pallet hinges and along the centreline.
// The six pieces share edge vertices when the pallets lie flat.
function shield(k: Kit, layer: number) {
	const reach = 1 - layer * 0.014,
		front = 11.6 * reach,
		back = -9.597 * reach;
	const name = "shield-" + (layer + 1);
	k.put(name, []);
	const rows = [2, 7, 11][k.detail]!,
		cols = [2, 8, 16][k.detail]!;
	for (const side of [-1, 1]) {
		for (const [part, base, stations] of [
			["aft", -hinge, [back, -hinge]],
			["middle", 0, [-hinge, waist, hinge]],
			["fore", hinge, [hinge, front]],
		] as const) {
			const sheet = new Kit(k.detail);
			function point(u: number, z: number): V {
				const width =
					z < waist
						? mix(0.86, 7.081, (z - back) / (waist - back))
						: mix(7.081, 1.25, (z - waist) / (front - waist));
				const x = side * u * width * reach;
				const bow =
					(0.92 + layer * 0.17) * ((x * x) / 50 + (z * z) / 121) + 0.1 * u;
				const ripple = k.detail
					? 0.012 * Math.sin(5 * pi * u) * Math.cos(1.4 * z)
					: 0;
				return [x, 0.02 + 0.06 * layer + bow + ripple, z - base];
			}
			// Shared normals across the sheet keep the specular highlight continuous.
			const upper = sheet.get(layer === 4 ? "bright" : "alloy");
			const lower = sheet.get(layer === 0 ? "oxide" : "satin");
			function row(z: number) {
				return Array.from({ length: cols + 1 }, (_, i) => {
					const u = i / cols,
						p = point(u, z);
					const dz = sub(point(u, z + 0.001), point(u, z - 0.001));
					const du = sub(point(u + 0.001, z), point(u - 0.001, z));
					const n = scale(cross(dz, du), side);
					corner(lower, p, scale(n, -1));
					return corner(upper, p, n);
				});
			}
			let prev = row(stations[0]);
			for (let m = 1; m < stations.length; m++) {
				const from = stations[m - 1]!,
					to = stations[m]!;
				for (let j = 0; j < rows; j++) {
					const z = mix(from, to, j / rows),
						end = mix(from, to, (j + 1) / rows);
					const next = row(end);
					for (let i = 0; i < cols; i++) {
						for (const face of [upper, lower])
							four(face, prev[i]!, next[i]!, next[i + 1]!, prev[i + 1]!);
					}
					prev = next;
					if (k.detail) sheet.rod("steel", point(1, z), point(1, end), 0.024);
				}
			}
			// Each corner pulls against a boom or the crossbar of a pallet.
			if (part === "middle")
				sheet.rod("graphite", point(1, waist), [side * 7.081, 0, waist], 0.026);
			else {
				const z = part === "fore" ? front : back;
				const end = part === "fore" ? 11.6 : -9.597;
				sheet.rod("graphite", point(1, z), [0, 0, end - base], 0.026);
				if (k.detail) sheet.rod("steel", point(0, z), point(1, z), 0.024);
			}
			k.put(
				"film-" + (layer + 1) + (side < 0 ? "-left-" : "-right-") + part,
				sheet.surfaces(),
				[0, 2, base],
				0,
				undefined,
				undefined,
				name,
			);
		}
	}
}

function pallets(k: Kit) {
	for (const s of [-1, 1]) {
		const end = s > 0 ? 11.6 - hinge : -9.597 + hinge;
		const frame = new Kit(k.detail);
		for (const x of [-0.67, 0.67]) {
			k.rod("graphite", [x, 1.54, s * 1.13], [x, 1.91, s * hinge], 0.17);
			frame.rod("graphite", [x, -0.1, 0], [x, -0.1, end], 0.13);
			frame.rod("satin", [x, -0.1, end], [x, 0.035, end], 0.16);
		}
		frame.rod("steel", [-1, -0.09, 0], [1, -0.09, 0], 0.18);
		frame.rod("steel", [-0.67, 0, end], [0.67, 0, end], 0.09);
		for (let i = 0; i < 6; i++) {
			const z = (end * i) / 6;
			frame.rod("tile", [-0.67, -0.1, z], [0.67, -0.1, z], 0.11);
			frame.rod("dark", [-0.67, -0.1, z], [0.67, -0.1, z + end / 6], 0.063);
			frame.box(
				"brass",
				[-0.59, -0.096, z + s * 0.055],
				[0.59, -0.04, z + end / 6 - s * 0.055],
			);
		}
		k.put(s < 0 ? "aft" : "fore", frame.surfaces(), [0, 2, s * hinge]);
		const arm = new Kit(k.detail);
		arm.rod("graphite", origin, [s * 7.081, 0, 0], 0.16, 0.086);
		arm.rod("satin", [s * 7.081, 0, 0], [s * 7.081, 0.19, 0], 0.14);
		k.put(s < 0 ? "boom-left" : "boom-right", arm.surfaces(), [0, 1.81, waist]);
	}
	for (let i = 0; i < 5; i++) shield(k, i);
}

function solar(k: Kit) {
	k.rod("dark", [0, 0.48, -1.22], [0, 0.48, -1.55], 0.17);
	const leaves = [-0.057, 0.057].map((y) => {
		const leaf = new Kit(k.detail);
		solarPanel(
			leaf,
			"satin",
			[-1.18, y - 0.046, -1.21],
			[1.18, y + 0.046, -0.01],
			1,
			null,
			{
				columns: [6, 0.012, 0.011],
				rows: [1, 0.017, 0],
				cell: () => "cell",
			},
		);
		leaf.rod("dark", [-1.14, 0, 0], [1.14, 0, 0], 0.065);
		return leaf.surfaces();
	});
	for (let j = 0; j < 5; j++) {
		k.put(
			"solar-" + (j + 1),
			leaves[j % 2]!,
			j ? [0, j % 2 ? -0.114 : 0.114, -1.22] : [0, 0.48, -1.55],
			0,
			undefined,
			undefined,
			j ? "solar-" + j : null,
		);
	}
}

export function webb(k: Kit, seed: number) {
	k.box("dark", [-1.66, 0.38, -1.29], [1.66, 1.95, 1.29], 0.18);
	k.can("black", 1.12, 0.18, 0.42);
	k.rim("satin", 1.19, 0, 0.23, 0.13);
	for (const s of [-1, 1]) {
		k.box("brass", [-1.4, 0.5, 1.27 * s], [1.4, 1.8, 1.33 * s]);
		if (k.detail)
			blanket(
				k,
				[-1.4 * s, 0.5, 1.33 * s],
				[2.8 * s, 0, 0],
				[0, 1.3, 0],
				0.042,
				seed + 2 + s,
			);
	}
	k.can("carbon", 0.71, 1.92, 2.9);
	k.rim("gold", 0.74, 2.76, 0.17, 0.08);
	const tower = new Kit(k.detail);
	tower.can("tile", 0.63, 2.74, 3.88);
	optics(tower);
	k.put("tower", tower.surfaces());
	for (const child of tower.children)
		k.children.push({ ...child, parent: child.parent ?? "tower" });
	solar(k);
	pallets(k);
}
