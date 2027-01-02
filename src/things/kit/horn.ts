import {
	bent,
	meshOf,
	rounds,
	solid,
	spun,
	type Row,
	type V,
} from "../../algorithms/solid";
import { plait } from "./northern";
import { thing, type Used } from "./thing";

/** A horn lying on its side. The bell of the horn and the brim of the cup are at +x. */
export function horn(kind: "cup" | "trumpet") {
	const cup = kind === "cup";
	return thing({
		means: cup
			? "An empty drinking horn with a closed tip and a bound rim"
			: "Gjallarhorn, a long curved horn to blow through the narrow end",
		values: {
			long: {
				means: "distance between the ends along the shaft",
				usual: cup ? 0.35 : 0.65,
				least: cup ? 0.25 : 0.45,
				most: cup ? 0.47 : 0.85,
			},
			wide: {
				means: "diameter at the wide end",
				usual: cup ? 0.08 : 0.15,
				least: cup ? 0.06 : 0.1,
				most: cup ? 0.1 : 0.19,
			},
			curl: {
				means: "how far the horn curves as a share of its length",
				usual: cup ? 0.31 : 0.34,
				least: 0.1,
				most: 0.48,
			},
			stuff: {
				means: "colour of the horn",
				usual: cup ? "walnut" : "porcelain",
				of: ["walnut", "beech", "porcelain", "black-steel"],
			},
			metal: {
				means: "metal at the ends and in the plait",
				usual: cup ? "brass" : "gold",
				of: ["brass", "gold", "silver"],
			},
		},
		make({ long, wide, curl, stuff, metal }) {
			const tip = cup ? 0.005 : 0.012;
			const r = wide / 2;
			const wall = cup ? 0.003 : 0.004;
			const radius = (t: number) =>
				tip +
				(r - tip) * (cup ? t * (0.8 + 0.2 * t) : 0.24 * t + 0.76 * t ** 2.5);
			const body = solid(),
				trim = solid(),
				band = solid();
			const sides = 16,
				rows = 10;
			// The cup has a solid point. The smaller end of the trumpet remains open through the mouthpiece.
			const section = (inner: boolean) => {
				const start = inner && cup ? 0.05 : 0;
				const profile = Array.from({ length: rows + 1 }, (_, i): Row => {
					const t = start + ((1 - start) * i) / rows;
					const slope =
						((r - tip) * (cup ? 0.8 + 0.4 * t : 0.24 + 1.9 * t ** 1.5)) / long;
					const n = (inner ? -1 : 1) / Math.hypot(1, slope);
					return [radius(t) - (inner ? wall : 0), long * t, n, -slope * n];
				});
				spun(body, inner ? profile.reverse() : profile, sides);
				if (cup && inner)
					spun(
						body,
						rounds([
							[radius(start) - wall, start * long],
							[0, start * long],
						]),
						sides,
					);
			};
			section(false);
			section(true);
			// Rings follow the flaring wall, with a darker backing for the crossed wires.
			const edge = (t: number) => t * long;
			const collar = (a: number, b: number, rise: number, out = trim) => {
				spun(
					out,
					rounds([
						[radius(a) - 0.001, edge(a)],
						[radius(a) + rise, edge(a)],
						[radius(b) + rise, edge(b)],
						[radius(b) - 0.001, edge(b)],
					]),
					sides,
				);
			};
			spun(
				trim,
				rounds([
					[cup ? 0 : tip - wall, 0],
					[tip + 0.003, 0, 0.001],
					[radius(0.06) + 0.0015, edge(0.06)],
					[radius(0.06) - 0.001, edge(0.06)],
				]),
				sides,
			);
			spun(
				trim,
				rounds([
					[radius(0.97) - 0.001, edge(0.97)],
					[radius(0.97) + 0.002, edge(0.97)],
					[r + 0.002, long, 0.001],
					[r - wall, long],
				]),
				sides,
			);
			collar(0.825, 0.955, 0.001, band);
			collar(0.82, 0.836, 0.0025);
			collar(0.944, 0.96, 0.0025);
			collar(0.132, 0.15, 0.002);
			plait(
				trim,
				(a, w, h) => {
					const t = 0.89 + w / long;
					const d = radius(t) + 0.002 + h;
					return [d * Math.cos(a), edge(t), d * Math.sin(a)];
				},
				[0, 1, 0],
				long * 0.039,
				cup ? 0.0026 : 0.0036,
				6,
			);
			// Centre the rings on a parabola, nearly straight by the lips at either end.
			// Rest the tip and the lowest point of the fittings on the same plane.
			const height = tip + 0.003;
			let rise = r + 0.002 - height;
			for (let i = 0; i < trim.position.length; i += 3) {
				const y = trim.position[i + 1]!;
				if (y > 0.001)
					rise = Math.max(rise, ((trim.position[i]! - height) * long) / y);
			}
			const place = ([x, y, z]: V): V => {
				const t = y / long;
				const bow = cup ? (1 - t) ** 2 - 0.5 : 0.5 - t * t;
				return [y - long / 2, height + rise * t - x, z + long * curl * bow];
			};
			for (const out of [body, trim, band]) bent(out, place);
			const held = cup ? 0.59 : 0.29;
			const uses: Record<string, Used> = cup
				? { drink: { at: place([0, long, 0]), round: r } }
				: { blow: { at: place([0, 0, 0]) } };
			return {
				parts: [
					{ name: "horn", stuff, shape: meshOf(body) },
					{ name: "band", stuff: "brown-leather", shape: meshOf(band) },
					{ name: "binding", stuff: metal, shape: meshOf(trim) },
				],
				grips: {
					one: {
						palm: place([-radius(held), edge(held), 0]),
						into: [0, -1, 0],
						about: 2 * radius(held),
						along: cup ? [0, 0, 1] : [1, 0, 0],
						...(!cup && { hangs: true as const }),
					},
				},
				uses,
			};
		},
	});
}
