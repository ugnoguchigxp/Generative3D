import { meshOf, post, solid } from "../algorithms/solid";
import { forged, swords } from "./kit/forged";
import { thing } from "./kit/thing";

export const scabbard = thing({
	means:
		"A sheath to have at one's side, with its sword in it or empty: curved like a samurai's, or straight like those of old tales",
	values: {
		long: swords.long,
		blade: { ...swords.blade, of: [...swords.blade.of, "tachi"] },
		holds: {
			means: "whether the sword is in it, or has been drawn",
			usual: "sword",
			of: ["sword", "nothing"],
		},
		stuff: {
			means: "what it is of",
			usual: "lacquer",
			of: ["lacquer", "lacquer-red", "walnut"],
		},
		metal: swords.metal,
	},
	make({ long, blade, holds, stuff, metal }) {
		const { parts, on, thick } = forged({
			long,
			curved: blade !== "straight",
			metal,
			sheath: stuff,
			empty: holds === "nothing",
		});
		let lift = 0;
		if (blade === "tachi") {
			const rings = solid(),
				ties = solid();
			for (const f of [-0.17, 0.028]) {
				const x = f * long,
					[, y, z] = on(x);
				post(rings, [x - 0.012, y, z], [x + 0.012, y, z], [0.046, 0.046], {
					sides: 14,
					bevel: 0,
				});
				post(
					ties,
					[x, y, z - 0.018],
					[x + 0.025, y - 0.008, -0.135 - (f + 0.17) * 0.21],
					[0.015, 0.013],
					{ sides: 6, bevel: 0 },
				);
			}
			parts.push(
				{ name: "hangers", stuff: "gold", shape: meshOf(rings) },
				{ name: "ties", stuff: "tan", shape: meshOf(ties) },
			);
			// Without a guard the two mounting bands support the empty scabbard.
			if (holds === "nothing") {
				for (const {
					shape: { position },
				} of parts)
					for (let i = 1; i < position.length; i += 3)
						lift = Math.max(lift, -position[i]!);
				for (const {
					shape: { position },
				} of parts)
					for (let i = 1; i < position.length; i += 3)
						position[i] = position[i]! + lift;
			}
		}
		const held = (x: number) => {
			const [, high, z] = on(x);
			return {
				palm: [x, high + lift - thick / 2, z],
				into: [0, 1, 0],
			} as const;
		};
		const far = long * 0.15;
		return {
			...(blade === "tachi" && { slung: true as const }),
			parts,
			grips: { both: { left: held(far), right: held(-far) } },
		};
	},
});
