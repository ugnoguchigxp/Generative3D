/** Handheld attributes of the Olympians. The grip, as well as the ornament, belongs to each design. */
import { bent, type V, type Flat } from "../algorithms/solid";
import { gatheredRice } from "../algorithms/japan-tools";
import { goldsmith, type Bench } from "./kit/greek";
import { bothSides, circle, grasp } from "./kit/japan";
import { snakeRod, sceptre, thyrsus } from "./kit/godstaff";
import { thing } from "./kit/thing";

function thunderbolt({ h, rod, face, bezel, collar, leaf }: Bench) {
	rod("ink", [0, -0.111, 0], [0, 0.111, 0], 0.032, 0.032, 12);
	for (const s of bothSides)
		h.moved(
			() => {
				collar(0.087, 0.031, 0.027);
				collar(0.125, 0.048, 0.053, "brass");
				const blade: Flat[] = [
					[-0.024, 0.121],
					[0.05, 0.292],
					[-0.01, 0.274],
					[0.108, 0.522],
					[-0.096, 0.209],
					[-0.025, 0.23],
					[-0.058, 0.117],
				];
				face("gold", blade, -0.013, 0.026);
				for (const sign of bothSides) {
					face(
						"glow",
						[
							[-0.024, 0.132],
							[0.024, 0.27],
							[-0.038, 0.25],
							[0.084, 0.478],
							[-0.073, 0.227],
							[-0.01, 0.248],
							[-0.043, 0.135],
						],
						sign > 0 ? 0.013 : -0.016,
						0.003,
					);
					for (let i = 0; i < 3; i++)
						leaf(
							"gold",
							[0, 0.109, 0],
							[sign * (0.209 - 0.033 * i), 0.231 - 0.044 * i, 0],
							0.046,
							0.011 * sign,
						);
				}
				bezel(0, 0.128, 0.044, 0.038, "ink-blue");
			},
			([x, y, z]) => [s * x, s * y, z],
		);
	return grasp(0, 0.032);
}

function grain({ rod, bow, leaf, collar }: Bench, seed: number) {
	// Keep the gathering point of the rice sheaf but stand the ears upright.
	for (const [i, stem] of gatheredRice(11, seed).entries()) {
		const point = (t: number): V => {
			const [x, y, z] = stem(t);
			return [x * 4.9, y * 2.8, z * 2.9];
		};
		bow(
			"bamboo",
			[point(0), point(0.29), point(0.59), point(0.75)],
			0.006,
			0.006,
			6,
			5,
		);
		const [x, y, z] = point(0.75);
		const p = (j: number, side = 0): V => [
			x * (1 + j * 0.045) + side * 0.014,
			y + 0.012 * j,
			z,
		];
		rod("bamboo", p(0), p(11), 0.005, 0.002);
		for (let k = 0; k < 8; k++) {
			const s = k % 2 ? 1 : -1;
			rod(
				(i + k) % 3 ? "gold" : "bag-yellow",
				p(k),
				p(k + 2, s),
				0.014,
				0.003,
				6,
			);
			if (k >= 5) rod("gold", p(k + 2, s), p(k + 5, 1.4 * s), 0.0028, 0.001, 4);
		}
		leaf(
			i % 2 ? "gold" : "print-green",
			point(0.41),
			[1.23 * x, y - 0.044, z],
			0.022,
		);
	}
	rod("lacquer-red", [0, 0.124, 0], [0, 0.236, 0], 0.04, 0.04, 12);
	for (const y of [0.13, 0.23]) collar(y, 0.023, 0.019);
	return grasp(0.18, 0.04);
}

/** A cut face with five membranes, under the crown of the calyx. */
function fruit({ h, turned, rod, leaf, bead, wreath }: Bench) {
	h.moved(
		() =>
			turned(
				"lacquer-red",
				[0, 0, 0],
				[
					[0, -0.045],
					[0.029, -0.039],
					[0.05, -0.021],
					[0.054, 0.002],
					[0, 0.002],
				],
				28,
			),
		([x, y, z]) => [x, -z, y],
	);
	rod("lace", [0, 0, 0.001], [0, 0, 0.004], 0.099, 0.097, 32);
	wreath(0, 0, 0.005, 0.049, "clay-red", 30, 0.004);
	for (let i = 0; i < 5; i++) {
		const a = (circle * i) / 5;
		for (let row = 0; row < 4; row++)
			for (let j = 0; j <= row; j++) {
				const t = a + ((j - row / 2) * 1.08) / (row + 1),
					r = 0.01 + 0.0103 * row;
				bead(
					(j + i + row) % 3 ? "ink-red" : "sign-red",
					[Math.cos(t) * r, Math.sin(t) * r, 0.004],
					0.0063,
				);
			}
		leaf(
			"clay-red",
			[0, 0.05, -0.006],
			[0.018 * Math.sin(a), 0.068, 0.013 * Math.cos(a) - 0.006],
			0.015,
		);
	}
	return { ...grasp(0, 0.098), palm: [-0.053, 0, 0] as V };
}

export const regalia = thing({
	means:
		"An attribute carried in one hand: a thunderbolt, a peacock sceptre, a snake staff, a thyrsus, a sheaf or a cut pomegranate",
	values: {
		kind: {
			means: "whose attribute it is and the form of the ornament",
			usual: "caduceus",
			of: [
				"thunderbolt",
				"sceptre",
				"caduceus",
				"kerykeion",
				"asclepius",
				"thyrsus",
				"wheat",
				"pomegranate",
			],
		},
		scale: {
			means: "size relative to its usual dimensions",
			usual: 1,
			least: 0.85,
			most: 1.1,
		},
	},
	make({ kind, scale }, chance) {
		const w = goldsmith();
		const grip =
			kind === "thunderbolt"
				? thunderbolt(w)
				: kind === "sceptre"
					? sceptre(w)
					: kind === "thyrsus"
						? thyrsus(w)
						: kind === "wheat"
							? grain(w, Math.floor(chance() * 1e6))
							: kind === "pomegranate"
								? fruit(w)
								: snakeRod(w, kind !== "asclepius", kind === "caduceus");
		const resize = ([x, y, z]: V): V => [x * scale, y * scale, z * scale];
		if (scale !== 1) for (const [, { box }] of w.h.boxes()) bent(box, resize);
		return w.finish({
			...grip,
			palm: resize(grip.palm),
			about: grip.about! * scale,
		});
	},
});
