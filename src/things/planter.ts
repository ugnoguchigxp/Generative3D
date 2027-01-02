import {
	block,
	boxed,
	cornered,
	oval,
	post,
	rounds,
	solid,
	type Solid,
} from "../algorithms/solid";
import { add, scale, sub, unit, type V } from "../algorithms/vector";
import { partsOf } from "./kit/soft";
import { thing } from "./kit/thing";

const TURN = Math.PI * (3 - Math.sqrt(5));

/** A folded blade. At the margins the two faces meet. A flower has shorter, rounder blades. */
function blade(
	out: Solid,
	root: V,
	angle: number,
	lift: number,
	long: number,
	flower = false,
) {
	const c = Math.cos(angle),
		s = Math.sin(angle);
	const along: V = [c * Math.cos(lift), Math.sin(lift), s * Math.cos(lift)];
	const side: V = [s, 0, -c];
	const up: V = [-c * Math.sin(lift), Math.cos(lift), -s * Math.sin(lift)];

	const widest = flower ? 0.69 : 0.48;
	const at = (u: number, v: number, h: number) =>
		add(add(add(root, along, long * u), side, long * v), up, long * h);
	for (const face of [1, -1]) {
		const n = out.position.length / 3;
		for (const [u, v] of [
			[0, 0],
			[0.33, -0.19],
			[widest + 0.16, -0.22],
			[1, 0],
			[widest + 0.16, 0.22],
			[0.33, 0.19],
		] as const) {
			const bend = flower ? 0.2 * u * u : 0.24 * u * (1 - u);
			out.position.push(...at(u, v, bend));
			const tilt = flower ? -0.4 * u : 0.48 * u - 0.24;
			out.normal.push(...unit(add(scale(up, face), along, tilt * face)));
		}
		out.position.push(...at(widest, 0, (flower ? 0.05 : 0.09) + face * 0.023));
		out.normal.push(...scale(up, face));
		for (let j = 0; j < 6; j++) {
			const a = n + j,
				b = n + ((j + 1) % 6);
			if (face > 0) out.index.push(n + 6, a, b);
			else out.index.push(n + 6, b, a);
		}
	}
}

export const planter = thing({
	means: "A pot or a trough with something green growing in it",
	values: {
		wide: { means: "how wide it is", usual: 0.6, least: 0.28, most: 1.6 },
		pot: {
			means: "how high the pot is, without what grows in it",
			usual: 0.46,
			least: 0.22,
			most: 0.7,
		},
		kind: {
			means: "a pot of burnt clay, a bowl of stone, or a trough of wood",
			usual: "clay",
			of: ["clay", "stone", "trough"],
		},
		plant: {
			means: "what grows in it: a box tree cut round, flowers, or a bush",
			usual: "box",
			of: ["box", "flowers", "bush"],
		},
	},
	make({ wide, pot, kind, plant }, chance) {
		const [body, feet, dirt, stems, green, young, bloom, pollen] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const trough = kind === "trough";
		const deep = trough ? Math.min(wide, 0.46) : wide;
		const half = wide / 2,
			wall = Math.min(0.035, wide * 0.075, deep * 0.085),
			r = wall * 0.2;
		const outline = trough
			? cornered(wide, deep, 0.014, 2)
			: oval(wide, wide, 44);
		const soil = pot - Math.min(pot * 0.105, wall * 1.22);
		if (trough) {
			const foot = pot * 0.08;
			for (const s of [-1, 1]) {
				block(
					feet,
					[wide * s * 0.37 - wall, 0, -deep * 0.42],
					[wide * s * 0.37 + wall, foot, deep * 0.42],
					r * 0.4,
				);
			}
			const rows = Math.max(2, Math.round(pot / 0.12));
			for (let row = 0; row < rows; row++) {
				const bottom = foot + ((pot - foot - wall) * row) / rows;
				const end = foot + ((pot - foot - wall) * (row + 1)) / rows;
				for (const s of [-1, 1]) {
					const z = s * (deep / 2 - wall * 0.32);
					block(
						body,
						[-half + wall * 0.3, bottom, z],
						[half - wall * 0.3, end, z - s * wall * 0.68],
						r * 0.38,
					);
					block(
						feet,
						[s * (half - wall * 0.32), bottom, -deep / 2 + wall],
						[s * (half - wall), end, deep / 2 - wall],
						r * 0.38,
					);
				}
			}
			boxed(
				body,
				outline,
				rounds(
					[
						[-wall, pot - wall],
						[0, pot - wall, r],
						[0, pot, r],
						[-wall, pot, r],
						[-wall, pot - wall],
					],
					2,
				),
				{ open: "both" },
			);
			block(
				body,
				[-half + wall, foot, -deep / 2 + wall],
				[half - wall, foot + wall, deep / 2 - wall],
				0,
			);
		} else {
			const b = kind === "clay" ? 0.65 : 0.48;
			const foot = Math.min(pot * 0.08, wall);
			const bead = Math.min(pot * 0.033, r * 1.8);
			const edge = pot - Math.min(pot * 0.18, wall * 2.35);
			boxed(
				body,
				outline,
				rounds(
					[
						[-half * (1 - b) - wall, foot * 0.3],
						[-half * (1 - b) - wall, 0, r * 0.35],
						[-half * (1 - b), 0, r * 0.55],
						[-half * (1 - b), foot, r * 0.7],
						...(kind === "clay"
							? ([
									[-half * 0.12, edge - 3 * bead],
									[-half * 0.11 + bead, edge - 2 * bead, bead * 0.5],
									[-half * 0.11, edge - bead, bead * 0.5],
									[-half * 0.11, edge],
								] as const)
							: ([
									[-half * 0.54, pot * 0.2, wall],
									[-half * 0.38, pot * 0.39, wall * 2],
									[-half * 0.17, pot * 0.6, wall * 2],
									[-half * 0.1, edge, wall],
								] as const)),
						[-r, edge, r],
						[0, pot - r, r],
						[-r, pot, r],
						[-wall, pot, r],
						[-wall, soil - wall * 0.5],
					],
					2,
				),
			);
		}
		const many = trough ? Math.max(1, Math.round(wide / deep)) : 1;
		const rowWidth = (wide - 2 * wall) / many;
		const span = Math.min(rowWidth, deep - 2 * wall);
		boxed(
			dirt,
			outline,
			rounds(
				[
					[-wall, soil - wall * 0.4],
					[-wall, soil],
					[-wall * 1.6, soil + wall * 0.15],
				],
				1,
			),
		);
		for (let row = 0; row < many; row++) {
			const x = (row - (many - 1) / 2) * rowWidth;
			const size = Math.min(span, 0.82);
			const level = soil + wall * 0.1;
			const topiary = plant === "box";
			const flowers = plant === "flowers";
			const root: V = [x, level - wall * 0.35, 0];
			const crown: V = [x, level + size * 0.53, 0];
			if (topiary)
				post(stems, root, crown, [size * 0.086, size * 0.045], {
					sides: 8,
					bevel: 0,
				});
			const count = Math.round(
				(topiary ? 44 : flowers ? 11 : 19) / Math.sqrt(many),
			);
			for (let i = 0; i < count; i++) {
				const angle = TURN * i + chance() * 0.25;
				const u = (i + 0.5) / count;
				const elevation = 1 - 1.86 * u;
				const reach = topiary
					? Math.sqrt(1 - elevation ** 2) * 0.27
					: Math.sqrt(u) * 0.38;
				const dx = Math.cos(angle) * reach * size,
					dz = Math.sin(angle) * reach * size;
				const foot: V = topiary ? crown : [x + dx * 0.43, root[1], dz * 0.43];
				const height = topiary
					? 0.53 + elevation * 0.27
					: (flowers ? 0.5 : 0.82) * (1 - u * 0.32) * (0.83 + chance() * 0.38);
				const tip: V = [x + dx, level + size * height, dz];
				const stem = size * (topiary ? 0.027 : 0.018);
				post(stems, foot, tip, [stem, stem * 0.52], { sides: 4, bevel: 0 });
				const leaves = topiary ? 6 : 8;
				for (let j = 0; j < leaves; j++) {
					const at = add(
						foot,
						sub(tip, foot),
						topiary ? 1 - j * 0.08 : 0.86 - j * 0.096,
					);
					const slope = topiary ? elevation * 0.55 : 0.45;
					blade(
						chance() < 0.28 ? young : green,
						at,
						angle + TURN * j,
						slope + chance() * 0.88 - 0.34,
						size * (topiary ? 0.204 : 0.242) * (0.78 + chance() * 0.45),
					);
				}
				if (flowers) {
					const width = size * (0.067 + chance() * 0.028);
					for (let k = 0; k < 7; k++)
						blade(
							bloom,
							tip,
							angle + (k * Math.PI * 2) / 7,
							0.1 + chance() * 0.24,
							width,
							true,
						);
					post(
						pollen,
						tip,
						add(tip, [0, 1, 0], width * 0.25),
						[width * 0.6, width * 0.44],
						{ sides: 8, bevel: width * 0.07 },
					);
				}
			}
		}
		return {
			parts: partsOf([
				[
					"pot",
					kind === "clay" ? "terracotta" : trough ? "oak" : "granite",
					body,
				],
				["ends", "oak-in", feet],
				["soil", "soil", dirt],
				["branches", plant === "box" ? "bark" : "stem", stems],
				["green", "leaf", green],
				["shoots", "leaf-young", young],
				["flowers", "petal", bloom],
				["centres", "lemon", pollen],
			]),
		};
	},
});
