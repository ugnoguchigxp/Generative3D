import { solarPanel } from "./solar";
import { Kit, circle, pi, quad, radial, type Paint } from "./kit";
import { pipe } from "./exterior";
import { add, type V } from "../vector";

const deck = 6.6,
	beam = 11.25;

// Pressurised modules are built from the docking ring out, along the local +Z axis.
function moduleOf(
	k: Kit,
	name: string,
	base: V,
	length: number,
	r: number,
	paint: Paint,
	yaw = 0,
	vertical = 0,
) {
	const canister = new Kit(k.detail);
	const collar = Math.min(1.16, 0.8 * r);
	const neck = Math.min(0.73, length * 0.19);
	canister.lathe(
		paint,
		[
			[0, 0],
			[collar, 0],
			[collar, neck * 0.27],
			[r, neck],
			[r, length - neck],
			[collar, length - 0.27 * neck],
			[collar, length],
			[0, length],
		],
		k.detail ? 24 : 12,
	);
	for (const y of [neck, length - neck])
		canister.rim("satin", r + 0.055, y - 0.082, 0.164, 0.14);
	for (const y of [0, length - 0.15])
		canister.rim("dark", collar + 0.084, y, 0.15, 0.21);
	canister.can("seam", collar * 0.78, length, length + 0.026);
	if (k.detail) {
		for (const [i, a] of circle(k.detail === 2 ? 12 : 6).entries()) {
			const from = neck + 0.17,
				to = length - neck - 0.17;
			canister.rod("alloy", radial(r, a, from), radial(r, a, to), 0.058);
			if (i % 2 === 0) {
				const p = radial(r + 0.11, a, from + 0.15),
					q = radial(r + 0.11, a, to - 0.15);
				pipe(
					canister,
					"gold",
					[radial(r, a, from), p, q, radial(r, a, to)],
					0.069,
				);
			}
		}
	}
	if (vertical < 0) canister.transform(([x, y, z]) => [x, -y, -z]);
	if (!vertical) canister.transform(([x, y, z]) => [x, -z, y]);
	k.put(name, canister.surfaces(), base, yaw);
}

function labs(k: Kit) {
	moduleOf(k, "destiny", [0, deck, -5.2], 10.5, 2.15, "pearl");
	moduleOf(k, "harmony", [0, deck, 5.3], 7.2, 2.2, "ivory");
	moduleOf(k, "adapter", [0, deck, 12.5], 2.5, 1.41, "graphite");
	moduleOf(k, "kibo", [2.1, deck, 8.9], 11.2, 2.2, "white", pi / 2);
	moduleOf(
		k,
		"kibo-logistics",
		[5.16, deck + 2.08, 8.9],
		4.1,
		2.13,
		"pearl",
		0,
		1,
	);
	moduleOf(k, "columbus", [-2.1, deck, 8.9], 6.95, 2.2, "pearl", -pi / 2);
	k.box("satin", [13.2, deck - 0.5, 6.64], [18.8, deck + 0.32, 11.16], 0.14);
	for (let i = 0; i < 4; i++) {
		const x = 13.61 + 1.28 * i;
		k.box(
			i % 2 ? "ivory" : "dark",
			[x, deck + 0.25, 7],
			[x + 0.89, deck + 1.12, 10.7],
			0.072,
		);
	}
	pipe(
		k,
		"pearl",
		[
			[12, deck + 1.7, 9],
			[14.1, 10.8, 9],
			[17.4, 10.1, 8.1],
			[17.4, 8.3, 8.1],
		],
		0.34,
	);
	moduleOf(k, "unity", [0, deck, -5.2], 5.5, 2.17, "ivory", pi);
	moduleOf(k, "quest", [-2.05, deck, -8], 5.49, 1.84, "white", -pi / 2);
	moduleOf(k, "tranquility", [2.05, deck, -8], 6.7, 2.2, "pearl", pi / 2);
	moduleOf(k, "leonardo", [0, deck - 2, -8], 6.45, 2.18, "ivory", 0, -1);
	const dome = new Kit(k.detail);
	dome.lathe(
		"alloy",
		[
			[0, 0],
			[1.45, 0],
			[1.45, 0.58],
			[0.64, 1.4],
			[0, 1.4],
		],
		8,
	);
	dome.can("glass", 0.48, 1.39, 1.46);
	for (const a of circle(8)) {
		const at = (d: number, h: number, t: number) =>
			add(radial(d, a, h), radial(t, a + pi / 2));
		quad(
			dome.get("glass"),
			at(1.28, 0.78, -0.38),
			at(1.28, 0.78, 0.38),
			at(0.77, 1.27, 0.22),
			at(0.77, 1.27, -0.22),
		);
	}
	dome.transform(([x, y, z]) => [x, -y, -z]);
	k.put("cupola", dome.surfaces(), [6, 4.5, -8]);
	moduleOf(k, "pma", [0, deck, -10.7], 2.5, 1.48, "tile", pi);
	moduleOf(k, "zarya", [0, deck, -13.2], 12.6, 2.06, "blanket", pi);
	moduleOf(k, "rassvet", [0, 4.65, -17], 5.8, 1.18, "white", 0, -1);
	moduleOf(k, "zvezda", [0, deck, -25.8], 13.1, 2.1, "ivory", pi);
	moduleOf(k, "poisk", [0, 8.5, -28], 4.1, 1.2, "pearl", 0, 1);
	moduleOf(k, "pirs", [0, 4.7, -28], 4.1, 1.2, "ivory", 0, -1);
	for (const s of [-1, 1]) {
		k.rod("dark", [s * 1.8, deck, -33.5], [s * 3.1, deck, -33.5], 0.42);
		for (let i = 0; i < 7; i++) {
			const x = 3 + i * 1.91;
			const face = {
				columns: [1, 0.07 / 1.9, 0],
				rows: [1, 0.08 / 3.44, 0],
				cell: () => "blue" as const,
			} as const;
			solarPanel(
				k,
				"steel",
				[s * x, deck - 0.13, -35.22],
				[s * (x + 1.9), deck + 0.13, -31.78],
				1,
				face,
				face,
			);
		}
	}
	// Canadarm2 on the mobile base.
	const arm = new Kit(k.detail);
	const joints: V[] = [
		[0, 0, 0],
		[0, 1.47, 0],
		[1.3, 2.65, 1.51],
		[6.6, 4.37, 4.24],
		[9.2, 1.31, 10.02],
		[10.13, 1.57, 10.57],
	];
	pipe(arm, "ivory", joints, 0.4);
	for (const v of joints)
		arm.rod("tile", add(v, [-0.38, 0, 0]), add(v, [0.38, 0, 0]), 0.77);
	k.put("arm", arm.surfaces(), [-14, beam + 1.36, 0], 0, {
		hinge: [0, 1, 0],
		turn: -0.79,
	});
}

function truss(k: Kit) {
	const girder = new Kit(k.detail);
	for (const y of [-1.38, 1.38])
		for (const z of [-1.46, 1.46])
			girder.box(
				"pearl",
				[-47, y - 0.118, z - 0.122],
				[47, y + 0.118, z + 0.122],
			);
	for (let i = 0; i <= 32; i++) {
		const x = 47 * (i / 16 - 1);
		for (const s of [-1, 1]) {
			girder.box(
				"satin",
				[x - 0.09, -1.4, s * 1.46 - 0.081],
				[x + 0.09, 1.4, s * 1.46 + 0.081],
			);
			if (i < 32) {
				const y = i % 2 ? 1.38 : -1.38;
				girder.rod(
					"ivory",
					[x, y, s * 1.46],
					[x + 47 / 16, -y, s * 1.46],
					0.164,
				);
				girder.rod(
					"steel",
					[x, 1.38, s * 1.46],
					[x + 47 / 16, 1.38, -s * 1.46],
					0.132,
				);
			}
		}
		if (i < 32 && (i % 4 !== 2 || Math.abs(x) < 17))
			girder.box(
				i % 3 ? "pearl" : "dark",
				[x + 0.1, -1.17, -1.22],
				[x + 2.81, 1.26, 1.22],
			);
	}
	for (const s of [-1, 1]) {
		girder.rod("graphite", [s * 21.1, 0, 0], [s * 23.6, 0, 0], 4.17);
		girder.rod("bright", [s * 21.4, 0, 0], [s * 22.4, 0, 0], 4.28);
		girder.rod(
			"satin",
			[s * 1.32, -0.955, 0],
			[s * 0.67, deck - beam + 1.5, 0],
			0.47,
		);
	}
	k.put("truss", girder.surfaces(), [0, beam, 0]);
}

function radiators(k: Kit) {
	// Three banks of eight white radiator panels on each of the inner trusses.
	const rack = new Kit(k.detail);
	const start = 5,
		pitch = 4.86,
		width = 4.64;
	for (let bay = 0; bay < 3; bay++) {
		const x = start + bay * pitch;
		rack.rod("dark", [x + 2.32, 0, 0], [x + 2.32, 0, -15], 0.32);
		for (let i = 0; i < 8; i++) {
			const z = -1.85 - i * 1.71;
			rack.box(
				i % 2 ? "white" : "ivory",
				[x, -0.082, z - 1.64],
				[x + width, 0.082, z],
			);
			if (k.detail)
				rack.box("pearl", [x + 2.24, -0.099, z - 1.64], [x + 2.4, 0.099, z]);
		}
	}
	const panels = rack.surfaces();
	k.put("radiator-right", panels, [0, beam, 0]);
	k.put("radiator-left", panels, [-2 * (start + pitch) - width, beam, 0]);
}

function wings(k: Kit) {
	const wing = new Kit(k.detail);
	wing.rod("alloy", [0, 0, 0], [0, 0, 36.5], 0.33);
	wing.rod("dark", [0, 0, 0.75], [0, 0, 2.84], 1.07);
	const rows = [12, 32, 68][k.detail]!;
	for (const s of [-1, 1]) {
		for (const z of [2.76, 36.4])
			wing.rod("ivory", [0, 0, z], [s * 5.86, 0, z], 0.21);
		const grid = {
			columns: [3, 0.013, 0.008],
			rows: [rows, 0.002, 0.022 / rows],
		} as const;
		solarPanel(
			wing,
			"copper",
			[s * 0.39, -0.061, 2.79],
			[s * 5.76, 0.061, 36.38],
			1,
			{ ...grid, cell: (i) => (i === 1 ? "cell" : "solar") },
			{ ...grid, cell: (i) => (i === 1 ? "oxide" : "heat") },
		);
		for (const x of [0.41, 5.74])
			wing.rod("gold", [s * x, 0, 2.8], [s * x, 0, 36.37], 0.125);
	}
	const mesh = wing.surfaces();
	for (const s of [-1, 1])
		for (const t of [-1, 1])
			for (const x of [30.5, 44.5]) {
				const name =
					(s < 0 ? "starboard" : "port") +
					(x < 40 ? "-inner" : "-outer") +
					(t > 0 ? "-front" : "-back");
				k.put(name, mesh, [x * s, beam, 0], t > 0 ? 0 : pi, {
					hinge: [0, 0, 1],
					turn: t * pi * 0.48,
				});
			}
}

export function station(k: Kit) {
	truss(k);
	labs(k);
	radiators(k);
	wings(k);
}
