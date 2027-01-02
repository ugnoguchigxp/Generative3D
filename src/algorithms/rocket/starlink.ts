import { solarPanel } from "./solar";
import { Kit, pi, circle, type Paint } from "./kit";
import { plate, type V } from "../solid";

// Falcon 9 V2 Mini. Earth faces -Y, and the solar wings turn around X.
function array(k: Kit) {
	const wing = new Kit(k.detail);
	wing.rod("dark", [0, 0, 0], [0.61, 0, 0], 0.166);
	wing.rod("alloy", [0.13, 0, 0], [0.36, 0, 0], 0.23);
	for (const s of [-1, 1]) {
		wing.rod("satin", [0.29, 0, 0], [0.79, 0, 1.67 * s], 0.062);
		wing.rod("bright", [0.72, 0, 1.86 * s], [13.65, 0, 1.86 * s], 0.046);
	}
	const rows = [4, 8, 16][k.detail]!;
	for (let l = 0; l < 6; l++) {
		const x = 0.75 + 2.15 * l;
		solarPanel(
			wing,
			"satin",
			[x, -0.026, -1.85],
			[x + 2.125, 0.023, 1.85],
			1,
			{
				border: "brass",
				columns: [6, 0.01, 0.003],
				rows: [rows, 0.012, 0.026 / rows],
				cell: (i, j) => ((j + 2 * l + i) % 13 ? "cell" : "solar"),
			},
			{
				columns: [1, 0.012, 0],
				rows: [2, 0.025, 0.014],
				cell: () => "graphite",
			},
		);
		for (const s of [-1, 1]) {
			if (k.detail)
				wing.rod(
					"alloy",
					[x + 2.135, 0, 1.49 * s],
					[x + 2.135, 0, 1.72 * s],
					0.091,
				);
		}
	}
	const mesh = wing.surfaces();
	for (const s of [-1, 1])
		k.put(
			s < 0 ? "solar-left" : "solar-right",
			mesh,
			[1.35 * s, 0.3, 0],
			s < 0 ? pi : 0,
			{ hinge: [1, 0, 0], turn: (s * pi) / 2 },
		);
}

export function starlink(k: Kit) {
	const outline = (x: number, z: number) =>
		[
			[-x + 0.38, -z],
			[x - 0.38, -z],
			[x, -z + 0.44],
			[x, z - 0.44],
			[x - 0.38, z],
			[-x + 0.38, z],
			[-x, z - 0.44],
			[-x, -z + 0.44],
		] as const;
	plate(k.get("graphite"), outline(1.41, 2.05), "y", [0.075, 0.388]);
	plate(k.get("satin"), outline(1.4, 2.04), "y", [0.38, 0.408]);
	plate(k.get("pearl"), outline(1.37, 1.97), "y", [0.042, 0.082]);
	for (const s of [-1, 1]) {
		k.box("steel", [s * 1.312, 0.1, -1.54], [s * 1.43, 0.38, 1.54]);
		for (let i = 0; i < 4; i++) {
			const z = -1.665 + 0.853 * i;
			k.box(
				"tile",
				[s * 0.034, 0.403, z],
				[s * 1.124, 0.439, z + 0.804],
				0.014,
			);
			k.box(
				"alloy",
				[s * 0.065, 0.438, z + 0.034],
				[s * 1.076, 0.457, z + 0.766],
			);
			if (k.detail)
				for (let j = 1; j < 6; j++)
					k.box(
						"satin",
						[s * 0.1, 0.457, z + 0.12 * j],
						[s * 1.037, 0.462, z + 0.12 * j + 0.019],
					);
		}
		for (let i = 0; i < 3; i++) {
			const z = -1.61 + 1.079 * i;
			k.box("dark", [s * 0.025, 0.008, z], [s * 1.024, 0.054, z + 1.04], 0.014);
			k.box("blanket", [s * 0.052, 0, z + 0.03], [s * 0.997, 0.01, z + 1.01]);
		}
		for (const z of [-1.45, 1.45]) {
			k.rod("black", [s * 1.205, 0.019, z], [s * 1.205, 0.458, z], 0.21);
			k.rod("bright", [s * 1.205, 0.452, z], [s * 1.205, 0.48, z], 0.155);
		}
	}
	// Three inter-satellite optical terminals and the annular ion thruster.
	function optic(pos: V, yaw: number) {
		const head = new Kit(k.detail);
		head.box("carbon", [-0.149, -0.062, -0.18], [0.149, 0.171, 0.107], 0.026);
		for (const [paint, d, z] of [
			["alloy", 0.179, 0.08],
			["black", 0.148, 0.136],
			["glass", 0.109, 0.154],
		] satisfies [Paint, number, number][])
			head.rod(paint, [0, 0.067, z], [0, 0.067, z + 0.065], d);
		k.put("laser-" + (k.children.length + 1), head.surfaces(), pos, yaw);
	}
	optic([0, 0.449, 1.871], 0);
	for (const s of [-1, 1]) optic([s * 0.901, 0.449, -1.765], s * 2.64);
	const jet = new Kit(k.detail);
	jet.rod("dark", [0, 0, 0], [0, 0, 0.148], 0.371);
	jet.rod("ivory", [0, 0, 0.147], [0, 0, 0.17], 0.277);
	jet.rod("graphite", [0, 0, 0.169], [0, 0, 0.179], 0.215);
	jet.rod("alloy", [0, 0, 0.178], [0, 0, 0.185], 0.121);
	if (k.detail)
		for (const a of circle(8)) {
			const x = Math.cos(a) * 0.16,
				y = Math.sin(a) * 0.16;
			jet.rod("satin", [x, y, 0.148], [x, y, 0.159], 0.014);
		}
	k.put("thruster", jet.surfaces(), [0, 0.231, -2.016], pi);
	array(k);
}
