import {
	block,
	boxed,
	cornered,
	line,
	meshOf,
	plate,
	post,
	rounds,
	solid,
	spun,
	swept,
	type Solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { bearing, hoop, laid, LYING, raisedWords, shaft } from "./kit/ironwork";
import { thing } from "./kit/thing";

export const bipolar = thing({
	means:
		"An Edison dynamo of about 1890: two tall coils under an iron yoke, and between the poles at their feet an armature that a belt turns, with its copper ring and brushes",
	values: {
		high: {
			means: "how high it is with the ring that it is lifted by",
			usual: 2,
			least: 0.5,
			most: 2.6,
		},
		words: {
			means: "what stands on its brass plate, in Latin letters",
			usual: "EDISON",
			longest: 24,
		},
		yoke: {
			means: "what the sides of its yoke are painted like",
			usual: "lacquer-red",
			of: ["lacquer-red", "black-steel", "walnut"],
		},
		base: {
			means: "what its bed is painted like",
			usual: "iron",
			of: ["iron", "enamel", "brass"],
		},
	},
	make({ high, words, yoke, base }) {
		const k = high / 2;
		const own = {
			bed: solid(),
			poles: solid(),
			coils: solid(),
			bands: solid(),
			yoke: solid(),
			block: solid(),
			plate: solid(),
			words: solid(),
			boxes: solid(),
			shaft: solid(),
			wound: solid(),
			ring: solid(),
			pulley: solid(),
			brush: solid(),
			nuts: solid(),
			grip: solid(),
		};
		// All of it as if it were two metres high.
		boxed(
			own.bed,
			cornered(2.5, 1.36, 0.1, 4),
			rounds([
				[0, 0],
				[0, 0.05, 0.02],
				[-0.05, 0.09, 0.02],
				[-0.07, 0.19, 0.02],
				[-0.1, 0.2],
			]),
		);
		const middle = 0.56;
		const bore = 0.27;
		for (const s of [-1, 1])
			// Each pole goes round its half of the armature.
			plate(
				own.poles,
				[
					[s * 0.62, 0.2],
					[s * 0.62, 0.72],
					[s * 0.52, 0.86],
					[s * 0.12, 0.86],
					...Array.from({ length: 11 }, (_, i): [number, number] => {
						const a = 1.18 - (i / 10) * 2.36;
						return [
							s * Math.cos(a) * (bore + 0.02),
							middle + Math.sin(a) * (bore + 0.02),
						];
					}),
					[s * 0.12, 0.2],
				],
				"x",
				[-0.4, 0.4],
				40,
			);
		for (const s of [-1, 1]) {
			const z = s * 0.34;
			// Every turn of its wire is a ridge.
			const coil = solid();
			const turns = 17;
			spun(
				coil,
				Array.from({ length: 2 * turns + 1 }, (_, i) => {
					const y = 0.88 + (0.61 * i) / (2 * turns);
					const out = i % 2;
					return [out ? 0.262 : 0.25, y, 1, 0] as const;
				}),
				32,
			);
			laid(own.coils, coil, [0, 0, z]);
			for (const y of [0.855, 1.485])
				post(own.bands, [0, y, z], [0, y + 0.03, z], [0.58, 0.58], {
					sides: 36,
					bevel: 0.006,
				});
		}
		block(own.block, [-0.27, 1.515, -0.66], [0.27, 1.8, 0.66], 0.012);
		for (const s of [-1, 1])
			block(own.yoke, [s * 0.27, 1.525, -0.64], [s * 0.295, 1.79, 0.64], 0.004);
		block(own.plate, [-0.23, 1.55, 0.655], [0.23, 1.77, 0.675], 0.004);
		raisedWords(own.words, words, [0, 1.66, 0.675], [0.4, 0.13], 0.008);
		for (const s of [-1, 1]) {
			const z = s * 0.4;
			post(own.nuts, [0, 1.795, z], [0, 1.81, z], [0.15, 0.15], { sides: 20 });
			post(own.nuts, [0, 1.805, z], [0, 1.85, z], [0.11, 0.105], { sides: 6 });
			post(own.nuts, [0, 1.845, z], [0, 1.885, z], [0.05, 0.05], { sides: 10 });
			// Where the wires go out.
			for (const x of [-0.13, 0, 0.13])
				post(
					own.nuts,
					[0.29, 1.62, x + 0.2 * s],
					[0.36, 1.62, x + 0.2 * s],
					[0.045, 0.03],
					{ sides: 8 },
				);
		}
		// The ring that a crane takes it by.
		post(own.boxes, [0, 1.79, 0], [0, 1.85, 0], [0.13, 0.09], { sides: 14 });
		swept(
			own.boxes,
			line(
				Array.from({ length: 17 }, (_, i): V => {
					const a = -Math.PI / 2 + (i / 16) * 2 * Math.PI;
					return [Math.cos(a) * 0.058, 1.9195 + Math.sin(a) * 0.058, 0];
				}),
			),
			[0.045, 0.045],
			{ up: [0, 0, 1], rows: 16, sides: 8 },
		);
		// What turns: made round the shaft and lifted to it.
		const turning = (out: Solid, make: (own: Solid) => void) => {
			const it = solid();
			make(it);
			laid(out, it, [0, middle, 0]);
		};
		turning(own.shaft, (it) => shaft(it, 0.11, [-1.62, 1.18]));
		turning(own.wound, (it) => {
			const wound = solid();
			spun(
				wound,
				rounds(
					[
						[0.07, -0.66],
						[0.17, -0.63, 0.03],
						[0.255, -0.47, 0.05],
						[bore - 0.02, -0.4, 0.02],
						[bore - 0.02, 0.4, 0.02],
						[0.255, 0.47, 0.05],
						[0.16, 0.6, 0.03],
						[0.1, 0.62],
					],
					3,
				),
				32,
			);
			laid(it, wound, [0, 0, 0], LYING);
			// Cords hold its wires down.
			for (const x of [-0.36, -0.18, 0, 0.18, 0.36])
				hoop(it, [bore - 0.03, bore - 0.012], [x - 0.012, x + 0.012], 28);
		});
		turning(own.ring, (it) => {
			hoop(it, [0.05, 0.13], [0.62, 0.82], 36, 0.004);
			for (let i = 0; i < 18; i++) {
				const a = (i / 18) * 2 * Math.PI;
				const [y, z] = [Math.cos(a) * 0.131, Math.sin(a) * 0.131];
				post(it, [0.63, y, z], [0.81, y, z], [0.007, 0.007], {
					sides: 3,
					bevel: 0,
				});
			}
		});
		turning(own.pulley, (it) => {
			hoop(it, [0.05, 0.3], [-1.6, -1.22], 40, 0.012);
			hoop(it, [0.28, 0.33], [-1.24, -1.2], 40, 0.01);
		});
		for (const x of [-1.0, 1.02])
			bearing(own.boxes, [x, middle, 0], 0.14, 0.24, middle - 0.19);
		for (const s of [-1, 1]) {
			post(
				own.brush,
				[0.72, middle + s * 0.03, s * 0.28],
				[0.72, middle + s * 0.06, s * 0.125],
				[0.05, 0.03],
				{ sides: 4, bevel: 0.002 },
			);
			block(
				own.brush,
				[0.67, middle - 0.02, s * 0.27],
				[0.77, middle + 0.09, s * 0.32],
				0.006,
			);
		}
		// The brushes sit on a rocker that is turned by hand.
		const rocker = solid();
		hoop(rocker, [0.09, 0.3], [0.85, 0.875], 32);
		laid(own.brush, rocker, [0, middle, 0]);
		post(
			own.brush,
			[0.86, middle + 0.27, 0.05],
			[0.93, middle + 0.62, 0.14],
			[0.03, 0.025],
		);
		post(
			own.grip,
			[0.925, middle + 0.6, 0.135],
			[0.96, middle + 0.76, 0.18],
			[0.05, 0.035],
		);
		const names = {
			bed: base,
			poles: "black-steel",
			coils: "carob-pod",
			bands: "walnut",
			yoke,
			block: "iron",
			plate: "black-steel",
			words: "gold",
			boxes: "black-steel",
			shaft: "steel",
			wound: "axle",
			ring: "copper",
			pulley: "brown-leather",
			brush: "brass",
			nuts: "brass",
			grip: "lacquer",
		} as const;
		const turns = new Set(["shaft", "wound", "ring", "pulley"]);
		return {
			parts: (Object.keys(own) as (keyof typeof own)[]).map((name) => {
				const { position, normal, index } = own[name];
				return {
					name,
					stuff: names[name],
					shape: meshOf({
						position: position.map((v) => v * k),
						normal,
						index,
					}),
					...(turns.has(name) && { on: "armature" }),
				};
			}),
			joints: [
				{
					name: "armature",
					at: [0, middle * k, 0],
					turns: { about: [-1, 0, 0], most: 2 * Math.PI },
				},
			],
		};
	},
});
