import { bent, type V } from "../../algorithms/solid";
import { goldsmith } from "./greek";
import { bothSides, circle } from "./japan";

/** Relief fitted to the circular board. Its two handholds and furniture stay behind the board. */
export function aspis(
	owl: boolean,
	r: number,
	metal: "iron" | "brass" | "steel",
) {
	const { h, rod, wreath, leaf, bezel, face, bow } = goldsmith();
	const field = owl ? "ink" : "lacquer-red";
	const rim = owl ? "gold" : "copper";
	const stone = owl ? "leather" : "black-steel";
	rod(field, [0, 0, -0.002], [0, 0, 0.004], 0.53, 0.53, 56);
	wreath(0, 0, 0.005, 0.259, metal, 56, 0.016);
	wreath(0, 0, 0.005, 0.207, "gold", 48, 0.009);
	wreath(0, 0, 0.005, 0.142, rim, 40, 0.009);
	const polar = (k: number, d: number, z: number): V => [
		d * Math.sin(k),
		d * Math.cos(k),
		z,
	];
	for (let i = 0; i < 24; i++) {
		const a = (i * circle) / 24;
		const [x, y] = polar(a, 0.23, 0);
		if (i % 3 === 0) bezel(x, y, 0.007, 0.016, stone, rim);
		else
			leaf(
				"gold",
				polar(a - 0.11, 0.217, 0.006),
				polar(a + 0.11, 0.243, 0.006),
				0.024,
			);
		const j = a + circle / 48;
		if (!owl || i < 4 || i >= 20)
			face(
				i % 2 ? "gold" : rim,
				[
					[0.148 * Math.sin(a), 0.148 * Math.cos(a)],
					[0.196 * Math.sin(j), 0.196 * Math.cos(j)],
					[
						0.148 * Math.sin(a + circle / 24),
						0.148 * Math.cos(a + circle / 24),
					],
				],
				0.004,
				0.006,
			);
	}
	rod(stone, [0, 0, 0.004], [0, 0, 0.017], 0.277, 0.257, 40);
	if (owl) {
		for (const s of bothSides) {
			bow(
				"gold",
				[
					[0, -0.164, 0.009],
					[s * 0.116, -0.124, 0.009],
					[s * 0.17, -0.013, 0.009],
					[s * 0.14, 0.085, 0.009],
				],
				0.008,
			);
			for (let i = 0; i < 6; i++) {
				const a = Math.PI - 0.26 - i * 0.37;
				for (const d of [1, -1])
					leaf(
						"gold",
						polar(s * a, 0.166, 0.01),
						polar(s * (a - 0.29), 0.176 + 0.021 * d, 0.01),
						0.019,
					);
			}
			const x = 0.054 * s;
			face(
				"gold",
				[
					[0, 0.055],
					[0.106 * s, 0.091],
					[0.084 * s, 0.029],
					[0, -0.051],
				],
				0.016,
				0.008,
			);
			rod("gold", [x, 0.014, 0.017], [x, 0.014, 0.028], 0.107, 0.094, 20);
			rod("ink", [x, 0.014, 0.027], [x, 0.014, 0.03], 0.074, 0.074, 18);
			bezel(x, 0.014, 0.031, 0.025, "ink");
			for (let j = 0; j < 3; j++)
				leaf(
					"gold",
					[s * (0.08 - j * 0.021), -0.028, 0.019],
					[s * (0.053 - j * 0.018), -0.084 - j * 0.018, 0.019],
					0.018,
				);
		}
		face(
			"gold",
			[
				[-0.022, -0.026],
				[0, -0.076],
				[0.022, -0.026],
				[0, 0],
			],
			0.024,
			0.012,
		);
	} else {
		for (const s of bothSides) {
			const z = s > 0 ? 0.025 : 0.036;
			rod("gold", [-s * 0.079, -0.103, z], [s * 0.063, 0.077, z], 0.013);
			face(
				"gold",
				[
					[s * 0.031, 0.062],
					[s * 0.094, 0.114],
					[s * 0.063, 0.039],
					[s * 0.054, 0.066],
				],
				z - 0.005,
				0.01,
			);
			rod("gold", [-s * 0.077, -0.078, z], [-s * 0.057, -0.094, z], 0.01);
		}
		bezel(0, 0, 0.043, 0.042, "lacquer-red");
	}
	const scale = r / 0.3;
	const lift = h.reach(2)[1] * scale;
	// +x is up, -y faces out, z runs to the left.
	for (const [, { box }] of h.boxes())
		bent(box, ([x, y, z]) => [y * scale, lift - z * scale, -x * scale]);
	return {
		parts: h.parts().map((p) => ({ ...p, name: "relief-" + p.name })),
		lift,
	};
}
