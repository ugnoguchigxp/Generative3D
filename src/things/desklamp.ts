import {
	bent,
	line,
	meshOf,
	plate,
	post,
	rounds,
	solid,
	spun,
	swept,
} from "../algorithms/solid";
import { about, gently, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";

export const desklamp = thing({
	means:
		"A lamp that stands on a desk and lights what one reads or writes: with a long shade of green glass on a stem of brass, or with a bell of metal on a bent arm",
	values: {
		high: { means: "how high it is", usual: 0.4, least: 0.28, most: 0.6 },
		kind: {
			means:
				"what it is like: banker (a long shade of glass) or bell (a round one of metal on a bent arm)",
			usual: "banker",
			of: ["banker", "bell"],
		},
		lit: { means: "whether it is lit", usual: "on", of: ["on", "off"] },
		shade: {
			means: "what its shade is of",
			usual: "green-glaze",
			of: ["green-glaze", "enamel", "black-steel", "brass"],
		},
		metal: {
			means: "what holds it",
			usual: "brass",
			of: ["brass", "black-steel", "nickel"],
		},
	},
	make({ high, kind, lit, shade: own, metal }) {
		const [stand, shade, lining, bulb] = [solid(), solid(), solid(), solid()];
		const foot = high * 0.2;
		spun(
			stand,
			rounds([
				[0, 0],
				[foot, 0, 0.002],
				[foot, 0.012, 0.004],
				[foot * 0.55, 0.02, 0.006],
				[0.011, 0.036, 0.006],
				[0, 0.038],
			]),
			26,
		);
		const glow = lit === "on" ? ("glow" as const) : ("opal" as const);
		if (kind === "banker") {
			const [half, r] = [high * 0.33, high * 0.17];
			// (The stem comes up behind it; the shade hangs before that.)
			const [y, z] = [high - r, high * 0.1];
			swept(
				stand,
				line([
					[0, 0.03, 0],
					[0, high * 0.5, 0],
					[0, y - r * 0.1, 0.002],
					[0, high - r * 0.24, z * 0.5],
					[0, high - 0.008, z],
				]),
				[() => 0.012, () => 0.012],
				{ rows: 14, sides: 8 },
			);
			/** Half a pipe, open below; `more`: how far in it is. */
			const trough = (out: typeof shade, more: number, thick: number) => {
				const steps = 14;
				const ring = (round: number) =>
					Array.from({ length: steps + 1 }, (_, i): [number, number] => {
						const turn = Math.PI * (0.06 + 0.88 * (i / steps));
						return [
							z + 1.05 * round * Math.cos(turn),
							y + round * Math.sin(turn),
						];
					});
				const flat = [...ring(r - more), ...ring(r - more - thick).reverse()];
				return { flat, half: half - more, out };
			};
			for (const { flat, half: wide, out } of [
				trough(shade, 0, 0.003),
				trough(lining, 0.003, 0.0012),
			]) {
				plate(out, flat, "x", [-wide, wide]);
			}
			// A rod of brass across each end, from the one lip of the shade to the other.
			const [low, lip] = [Math.PI * 0.06, r - 0.0015];
			const [across, up] = [
				1.05 * lip * Math.cos(low),
				y + lip * Math.sin(low),
			];
			for (const s of [-1, 1])
				post(
					stand,
					[s * half, up, z - across],
					[s * half, up, z + across],
					[0.005, 0.005],
					{ sides: 8, bevel: 0.0015 },
				);
			post(
				bulb,
				[-half * 0.55, y + r * 0.42, z],
				[half * 0.55, y + r * 0.42, z],
				[0.024, 0.024],
				{ sides: 12, bevel: 0.008 },
			);
		} else {
			const reach = high * 0.42;
			const r = high * 0.21;
			const deep = r * 0.95;
			const LEAN = 0.22;
			const neck: V = [0, high * 0.86, reach];
			swept(
				stand,
				line([
					[0, 0.03, 0],
					[0, high * 0.55, -high * 0.015],
					[0, high * 0.85, high * 0.03],
					[0, high - 0.006, reach * 0.42],
					[0, high * 0.955, reach * 0.8],
					neck,
				]),
				[() => 0.012, () => 0.012],
				{ rows: 20, sides: 8 },
			);
			// (Its bow is as high as asked, wherever the line runs highest.)
			let crest = 0;
			for (let i = 1; i < stand.position.length; i += 3)
				crest = Math.max(crest, stand.position[i]!);
			for (let i = 1; i < stand.position.length; i += 3)
				stand.position[i]! +=
					(high - crest) * gently((stand.position[i]! / high - 0.4) / 0.6);
			const hung = ([x, y, z]: V): V => {
				const [a, b, c] = about([1, 0, 0], LEAN, [x, y, z]);
				return [a, b + neck[1], c + neck[2]];
			};
			spun(
				shade,
				rounds(
					[
						[0, 0.012],
						[0.016, 0.012, 0.004],
						[0.02, -0.012, 0.006],
						[r * 0.72, -deep * 0.5, 0.012],
						[r, -deep, 0.001],
						[r - 0.0025, -deep, 0.001],
						[r * 0.7, -deep * 0.5 - 0.002, 0.012],
						[0.016, -0.018, 0.004],
						[0, -0.018],
					].reverse() as [number, number, number?][],
				),
				28,
			);
			bent(shade, hung);
			spun(
				lining,
				rounds(
					[
						[r * 0.66, -deep * 0.52],
						[r * 0.665, -deep * 0.52 - 0.001],
						[r * 0.955, -deep * 0.985],
						[r * 0.95, -deep * 0.985],
					].reverse() as [number, number][],
				),
				28,
			);
			bent(lining, hung);
			spun(
				bulb,
				rounds([
					[0, -deep * 0.92],
					[0.02, -deep * 0.78, 0.014],
					[0.024, -deep * 0.55, 0.014],
					[0.012, -0.02, 0.004],
					[0, -0.018],
				]),
				14,
			);
			bent(bulb, hung);
		}
		return {
			parts: [
				{ name: "stand", stuff: metal, shape: meshOf(stand) },
				{ name: "shade", stuff: own, shape: meshOf(shade) },
				{ name: "lining", stuff: "enamel", shape: meshOf(lining) },
				{ name: "bulb", stuff: glow, shape: meshOf(bulb) },
			],
		};
	},
});
