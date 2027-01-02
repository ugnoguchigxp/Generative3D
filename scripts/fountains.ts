/** Original statuary, in units of the height of the figure. Front is +Z. */
import { Document, NodeIO } from "@gltf-transform/core";
import { validateBytes } from "gltf-validator";
import { randomOf } from "../src/algorithms/random";
import { clay, type Clay, type Ring, type P } from "./fountains/clay";
import { carvings } from "./fountains/trevi";
import { finishMarble } from "./fountains/marble";
const { sin, cos, PI } = Math;
const tau = 2 * PI;
function angel({ oval, tube, surface }: Clay) {
	const rnd = randomOf(301);
	oval(0, 0.027, 0, 0.157, 0.037, 0.121, 0, 24);
	// A twisting fold from the raised knee reaches the ground. Smaller pleats wind around it.
	const gown = (a: number, t: number): P => {
		const angle = a - 0.54 * t + 0.114 * sin(t * 7 + a * 2);
		const pleat =
			1 + (0.097 * sin(17 * angle) + 0.042 * cos(31 * angle)) * (1 - 0.45 * t);
		const r = pleat * (0.086 + 0.044 * (1 - t) ** 3 + 0.025 * sin(PI * t));
		return [
			-0.025 * sin(t * 4) + sin(a) * r,
			0.032 + t * 0.658 + 0.014 * sin(5 * a) * (1 - t),
			r * 0.85 * cos(a) +
				0.062 *
					Math.exp(-((t - 0.526) ** 2) * 27) *
					Math.max(0, cos(a + 0.49)) ** 6,
		];
	};
	surface(96, 28, gown);
	for (let i = 0; i < 13; i++) {
		const rows: Ring[] = [];
		for (let j = 0; j <= 8; j++) {
			const t = j / 8;
			rows.push([
				...gown((i * tau) / 13 + t * 0.61, t),
				0.001 + 0.007 * sin(t * PI),
			]);
		}
		tube(rows, 6);
	}
	tube(
		[
			[0.018, 0.495, 0, 0.094, 0.076],
			[0.018, 0.616, 0, 0.081, 0.066],
			[0.008, 0.686, 0, 0.115, 0.078],
			[0, 0.755, 0, 0.117, 0.081],
			[0, 0.792, 0, 0.096, 0.057],
			[-0.008, 0.824, 0.003, 0.042],
			[-0.01, 0.88, 0.009, 0.037],
		],
		20,
	);
	for (let i = 0; i < 8; i++)
		tube(
			[
				[-0.115, 0.77 - i * 0.006, 0.024, 0.006],
				[-0.071, 0.72 - i * 0.012, 0.067, 0.009],
				[0.018, 0.677 - i * 0.009, 0.084, 0.011],
				[0.073, 0.643 - i * 0.007, 0.066, 0.008],
				[0.099, 0.593 - i * 0.005, 0.021, 0.003],
			],
			7,
		);
	// The face looks down toward the pool.
	oval(-0.013, 0.905, 0.013, 0.061, 0.084, 0.066, -0.17, 24);
	oval(-0.018, 0.876, 0.044, 0.048, 0.052, 0.043, -0.1, 18);
	oval(-0.019, 0.878, 0.088, 0.011, 0.022, 0.01);
	oval(-0.02, 0.862, 0.091, 0.012, 0.007, 0.011);
	oval(-0.02, 0.847, 0.083, 0.019, 0.005, 0.006);
	for (const s of [-1, 1]) {
		oval(-0.018 + s * 0.023, 0.89, 0.078, 0.015, 0.005, 0.008, 0.07 * s);
		oval(-0.018 + s * 0.024, 0.902, 0.074, 0.022, 0.006, 0.01, -s * 0.21);
		oval(-0.012 + s * 0.059, 0.888, 0.013, 0.01, 0.017, 0.012);
	}
	oval(-0.011, 0.934, -0.009, 0.071, 0.069, 0.072, 0, 18);
	oval(-0.008, 0.939, -0.075, 0.05, 0.044, 0.045);
	for (let i = 0; i < 33; i++) {
		const a = (tau * i) / 33;
		tube(
			[
				[0, 0.984, 0, 0.014],
				[0.061 * sin(a) - 0.011, 0.961, 0.063 * cos(a), 0.016],
				[0.066 * sin(a) - 0.012, 0.92 + 0.017 * cos(a), 0.068 * cos(a), 0.013],
				[
					0.056 * sin(a) - 0.01,
					0.852 + 0.079 * cos(a) + rnd() * 0.021,
					0.056 * cos(a),
					0.004,
				],
			],
			7,
		);
	}

	for (const s of [-1, 1]) {
		const arm: Ring[] =
			s === -1
				? [
						[-0.091, 0.765, 0, 0.052],
						[-0.149, 0.75, 0.014, 0.045],
						[-0.213, 0.693, 0.059, 0.031],
						[-0.282, 0.686, 0.125, 0.029],
						[-0.344, 0.668, 0.195, 0.018],
						[-0.379, 0.666, 0.22, 0.024, 0.012],
					]
				: [
						[0.102, 0.753, 0, 0.049],
						[0.145, 0.706, 0.01, 0.041],
						[0.164, 0.607, 0.055, 0.03],
						[0.148, 0.57, 0.128, 0.029],
						[0.09, 0.56, 0.169, 0.017],
						[0.066, 0.567, 0.173, 0.022],
					];
		tube(arm, 14);
		for (let j = 0; j < 4; j++)
			if (s < 0)
				tube(
					[
						[-0.377, 0.663 + j * 0.003, 0.211 + j * 0.008, 0.006],
						[-0.4, 0.661, 0.221 + j * 0.009, 0.005],
						[-0.417, 0.656, 0.229 + j * 0.009, 0.002],
					],
					6,
				);
			else
				tube(
					[
						[0.068, 0.557 + j * 0.007, 0.177, 0.006],
						[0.052, 0.555 + j * 0.008, 0.18, 0.006],
						[0.038, 0.557 + j * 0.007, 0.169, 0.003],
					],
					6,
				);
		tube(
			[
				[s * 0.109, 0.76, 0.018, 0.059],
				[s * 0.15, 0.701, 0.012, 0.062],
				[s * 0.175, 0.62, 0.029, 0.041],
				[s * 0.173, 0.55, 0.016, 0.015],
				[s * 0.159, 0.526, 0.013, 0.002],
			],
			10,
		);
		// Each wing has a leading spar, a folded surface and two overlapping ranks of quills.
		tube(
			[
				[s * 0.042, 0.733, -0.04, 0.037],
				[s * 0.145, 0.801, -0.065, 0.057],
				[s * 0.254, 0.983, -0.093, 0.045],
				[s * 0.355, 1.03, -0.128, 0.022],
				[s * 0.453, 1.014, -0.176, 0.001],
			],
			13,
		);
		for (let row = 0; row < 2; row++)
			for (let i = 0; i < 16; i++) {
				const t = i / 15;
				const x = 0.092 + 0.211 * t,
					y = 0.759 + 0.255 * Math.sin(t * 1.47);
				const dx = (0.186 + 0.046 * t) * (1 - 0.43 * row),
					dy = (0.286 - 0.265 * t) * (1 - row * 0.46);
				const z = -0.072 - 0.056 * t + 0.036 * row;
				tube(
					[
						[s * x, y, z, 0.013],
						[s * (x + 0.045), y - 0.063 * (1 - t), z, 0.031, 0.019],
						[s * (x + dx * 0.75), y - dy * 0.625, z - 0.017, 0.022, 0.012],
						[s * (x + dx), y - dy, z - 0.043, 0.001],
					],
					8,
				);
			}
	}
}
function horse({ oval, tube }: Clay) {
	tube(
		[
			[0, 0.052, -0.434, 0.003],
			[0.02, 0.204, -0.393, 0.051],
			[0.051, 0.22, -0.313, 0.057],
			[0.079, 0.096, -0.231, 0.093],
			[0.028, 0.123, -0.103, 0.145],
			[0, 0.31, 0.009, 0.194],
			[0, 0.472, 0.076, 0.184],
			[0, 0.68, 0.038, 0.14],
			[0, 0.853, 0.139, 0.103],
		],
		22,
	);
	oval(0, 0.838, 0.211, 0.112, 0.137, 0.156, 0, 18);
	tube(
		[
			[0, 0.861, 0.22, 0.094],
			[0, 0.815, 0.274, 0.082],
			[0, 0.752, 0.364, 0.063],
			[0, 0.734, 0.394, 0.057],
			[0, 0.722, 0.414, 0.001],
		],
		14,
	);
	oval(0, 0.699, 0.331, 0.065, 0.026, 0.075);
	for (const s of [-1, 1]) {
		oval(0.091 * s, 0.841, 0.236, 0.026, 0.026, 0.017);
		oval(0.036 * s, 0.759, 0.389, 0.016, 0.014, 0.01);
		tube([
			[s * 0.069, 0.9, 0.159, 0.037],
			[s * 0.076, 0.974, 0.164, 0.026],
			[s * 0.105, 1.036, 0.21, 0.001],
		]);
		tube(
			[
				[s * 0.091, 0.357, 0.06, 0.095],
				[s * 0.149, 0.451, 0.158, 0.065],
				[s * 0.199, 0.488, 0.307, 0.047],
				[s * 0.232, 0.351, 0.316, 0.031],
				[s * 0.241, 0.292, 0.369, 0.046],
				[s * 0.243, 0.265, 0.384, 0.01],
			],
			12,
		);
		for (let i = 0; i < 11; i++) {
			const y = 0.398 + 0.045 * i;
			tube(
				[
					[0, y, 0.01, 0.037],
					[s * 0.051, y + 0.091, -0.133 + 0.009 * i, 0.051],
					[
						s * (0.078 + 0.031 * sin(i * 2)),
						y + 0.039,
						-0.238 + 0.01 * i,
						0.021,
					],
					[s * 0.134, y - 0.067, -0.259 + 0.011 * i, 0.001],
				],
				7,
			);
		}
	}
}
function lion({ oval, tube }: Clay) {
	oval(0, 0.52, 0, 0.435, 0.477, 0.153, 0, 28);
	for (let i = 0; i < 32; i++) {
		const a = (tau * i) / 32,
			x = sin(a),
			y = cos(a);
		tube(
			[
				[0.245 * x, 0.51 + 0.265 * y, 0.153, 0.062],
				[0.297 * x, 0.5 + 0.33 * y, 0.21, 0.067],
				[0.373 * x + 0.028 * y, 0.5 + 0.404 * y, 0.153, 0.043],
				[0.439 * x + 0.045 * y, 0.5 + 0.48 * y, 0.062, 0.003],
			],
			8,
		);
	}
	oval(0, 0.54, 0.128, 0.263, 0.321, 0.126, 0, 22);
	for (const s of [-1, 1]) {
		oval(0.181 * s, 0.699, 0.195, 0.103, 0.103, 0.063);
		oval(0.103 * s, 0.569, 0.227, 0.073, 0.057, 0.033);
		oval(0.101 * s, 0.574, 0.266, 0.039, 0.032, 0.013);
		oval(0.113 * s, 0.622, 0.242, 0.121, 0.043, 0.039, s * 0.29);
		oval(0.082 * s, 0.413, 0.241, 0.102, 0.093, 0.081);
	}
	oval(0, 0.52, 0.235, 0.064, 0.124, 0.072);
	oval(0, 0.467, 0.312, 0.071, 0.047, 0.027);
	oval(0, 0.267, 0.233, 0.101, 0.07, 0.067);
	const rings: Ring[] = [];
	for (let i = 0; i <= 18; i++)
		rings.push([
			0.067 * sin((tau * i) / 18),
			0.345 + 0.061 * cos((tau * i) / 18),
			0.315,
			0.021,
		]);
	tube(rings);
}
for (const [name, sculpt] of Object.entries({
	angel,
	...carvings,
	horse,
	lion,
})) {
	const c = clay();
	sculpt(c);
	const marble = Object.hasOwn(carvings, name);
	const g = marble ? finishMarble(c.shape(), name) : c.shape();
	const doc = new Document(),
		buffer = doc.createBuffer(),
		scene = doc.createScene(name);
	doc.getRoot().setDefaultScene(scene);
	const attribute = (key: string) =>
		doc
			.createAccessor()
			.setBuffer(buffer)
			.setType("VEC3")
			.setArray(Float32Array.from(g.getAttribute(key).array));
	const material = doc
		.createMaterial()
		.setDoubleSided(true)
		.setMetallicFactor(marble ? 0 : 0.35)
		.setRoughnessFactor(0.56);
	material.setBaseColorFactor(
		marble ? [0.68, 0.622, 0.486, 1] : [0.052, 0.122, 0.098, 1],
	);
	const prim = doc
		.createPrimitive()
		.setAttribute("POSITION", attribute("position"))
		.setAttribute("NORMAL", attribute("normal"))
		.setIndices(
			doc
				.createAccessor()
				.setBuffer(buffer)
				.setType("SCALAR")
				.setArray(
					g.getAttribute("position").count < 65536
						? Uint16Array.from(g.getIndex()!.array)
						: Uint32Array.from(g.getIndex()!.array),
				),
		)
		.setMaterial(material);
	if (marble) {
		const colours = doc
			.createAccessor()
			.setBuffer(buffer)
			.setType("VEC3")
			.setNormalized(true)
			.setArray(Uint8Array.from(g.getAttribute("color").array));
		prim.setAttribute("COLOR_0", colours);
		if (!["charger", "river"].includes(name))
			doc.getRoot().getAsset().copyright =
				"Adapted from Google GNM, Apache-2.0. Posed and sculpted for Trevi.";
	}
	scene.addChild(
		doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)),
	);
	const data = await new NodeIO().writeBinary(doc);
	const result = await validateBytes(data);
	const errors = result.issues.messages.filter((m) => m.severity === 0);
	if (errors.length)
		throw Error(name + ": " + JSON.stringify(errors.slice(0, 2)));
	await Bun.write("src/parts/fountains/assets/fountain-" + name + ".glb", data);
}
