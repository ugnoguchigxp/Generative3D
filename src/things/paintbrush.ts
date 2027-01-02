import { meshOf, solid, type Solid, type V } from "../algorithms/solid";
import { corner, face, four } from "../algorithms/solid/pieces";
import { cross, mix, sub } from "../algorithms/vector";
import { colours, pigments } from "./kit/pigments";
import { thing, type Part } from "./kit/thing";

const handles = {
	beech: "beech",
	walnut: "walnut",
	black: "lacquer",
	red: "lacquer-red",
	green: "paint-green",
	blue: "paint-blue",
} as const;

/** From the butt towards -X. Each ring starts at +Z and goes over the top.
 * The ferrule joins round sections to flat ones. On the tuft the rings follow
 * the curve of the cut and the uneven line up to which paint has soaked in. */
const ring = (n: number, at: (z: number, y: number, i: number) => V) =>
	Array.from({ length: n }, (_, i) => {
		const a = (i * 2 * Math.PI) / n;
		return at(Math.cos(a), Math.sin(a), i);
	});

function join(out: Solid, rows: V[][]) {
	const n = rows[0]!.length;
	let previous: number[] = [];
	for (const [j, row] of rows.entries()) {
		const before = rows[j - 1] ?? row;
		const after = rows[j + 1] ?? row;
		const now = row.map((p, i) => {
			const around = sub(row[(i + 1) % n]!, row[(i + n - 1) % n]!);
			return corner(out, p, cross(around, sub(after[i]!, before[i]!)));
		});
		if (j)
			for (let i = 0; i < n; i++) {
				const k = (i + 1) % n;
				four(out, previous[i]!, previous[k]!, now[k]!, now[i]!);
			}
		previous = now;
	}
}

/** Close the cut across its thickness, not across the arc of a fan. */
function end(out: Solid, row: V[], direction: 1 | -1) {
	const n = row.length;
	const rim = row.map((p) => corner(out, p, [direction, 0, 0]));
	face(out, rim[0]!, rim[1]!, rim[n - 1]!);
	for (let i = 1; i < n / 2 - 1; i++)
		four(out, rim[i]!, rim[i + 1]!, rim[n - i - 1]!, rim[n - i]!);
	face(out, rim[n / 2]!, rim[n / 2 - 1]!, rim[n / 2 + 1]!);
}

export const paintbrush = thing({
	means:
		"An oil paint brush with a tapered wooden handle, a crimped metal ferrule and bristles that can carry paint",
	values: {
		kind: {
			means: "the cut of the bristles",
			usual: "filbert",
			of: ["flat", "filbert", "bright", "round", "fan"],
		},
		long: {
			means: "length of the exposed wooden handle",
			usual: 0.22,
			least: 0.12,
			most: 0.32,
		},
		thick: {
			means: "diameter at the grip",
			usual: 0.01,
			least: 0.006,
			most: 0.016,
		},
		shaft: {
			means: "the wood or colour of its lacquer",
			usual: "green",
			of: ["beech", "walnut", "green", "blue", "red", "black"],
		},
		metal: {
			means: "metal of the ferrule",
			usual: "nickel",
			of: ["nickel", "brass", "copper"],
		},
		grooves: {
			means: "number of crimp grooves around the ferrule",
			usual: 2,
			least: 0,
			most: 2,
			whole: true,
		},
		wide: {
			means:
				"width of the bundle at the ferrule, limited by the grip on a round brush",
			usual: 0.011,
			least: 0.003,
			most: 0.02,
		},
		tuft: {
			means: "length relative to the usual cut of this kind",
			usual: 1,
			least: 0.6,
			most: 1.6,
		},
		hair: {
			means: "colour of bare bristles",
			usual: "light",
			of: ["light", "dark"],
		},
		wear: {
			means: "how far the ends splay and fray with use",
			usual: 0.12,
			least: 0,
			most: 1,
		},
		paint: {
			means: "pigment on the tip",
			usual: "blue",
			of: colours,
		},
		load: {
			means: "how far up the bristles the paint reaches, zero for clean",
			usual: 0.32,
			least: 0,
			most: 1,
		},
	},
	make(
		{
			kind,
			long,
			thick,
			shaft,
			metal,
			grooves,
			wide,
			tuft,
			hair,
			wear,
			paint,
			load,
		},
		chance,
	) {
		const parts: Part[] = [];
		const round = kind === "round";
		const fan = kind === "fan";
		const h = thick / 2;
		const w = round ? Math.min(wide / 2, h * 0.78) : wide / 2;
		const d = round ? w : Math.min(h * 0.66, w * (fan ? 0.21 : 0.37) + 0.00036);
		const reach =
			tuft *
			{ flat: 0.024, filbert: 0.022, bright: 0.012, round: 0.026, fan: 0.025 }[
				kind
			];
		const sleeve = 0.026 + thick;
		const tip = -(long + sleeve + reach) / 2;
		const mouth = tip + reach;
		const neck = mouth + sleeve;
		const grip = neck + long * 0.24;
		const sides = 20;
		const circle = (x: number, r: number) =>
			ring(sides, (z, y) => [x, h + y * r, z * r]);
		const wood = solid();
		const butt = circle(-tip, h * 0.23);
		join(wood, [
			butt,
			circle(-tip - 0.001, h * 0.38),
			circle(-tip - 0.004, h * 0.42),
			circle(neck + long * 0.62, h * 0.72),
			circle(neck + long * 0.36, h * 0.94),
			circle(grip, h),
			circle(neck + long * 0.12, h),
			circle(neck + long * 0.04, h * 0.91),
			circle(neck, h * 0.85),
		]);
		end(wood, butt, 1);
		parts.push({ name: "handle", stuff: handles[shaft], shape: meshOf(wood) });

		// Crimp the round end. The lip follows the cross section of the hair.
		const band = solid();
		const rim = (x: number, extra: number) =>
			ring(sides, (z, y) => [
				mouth + x,
				h + y * (d + extra) * (round ? 1 : 1 + 0.38 * z * z),
				z * (w + extra),
			]);
		const lip = rim(0, 0.00023);
		join(band, [
			circle(neck, h * 0.85),
			circle(neck - 0.0004, h * 0.89),
			...[0.003, 0.006]
				.slice(0, grooves)
				.flatMap((x) => [
					circle(neck - x + 0.00055, h * 0.89),
					circle(neck - x, h * 0.82),
					circle(neck - x - 0.00055, h * 0.89),
				]),
			circle(neck - 0.011, h * 0.89),
			rim(0.007, 0.00032),
			rim(0.0008, 0.00038),
			lip,
		]);
		end(band, lip, -1);
		parts.push({ name: "ferrule", stuff: metal, shape: meshOf(band) });

		// The two faces meet at the same ragged edge. Keep the middle of
		// that edge at the contact point, even as the sides wear back.
		const count = fan ? 96 : 64;
		const fibres = Array.from({ length: count / 2 + 1 }, () => chance());
		const wetLength = load < 1e-6 ? 0 : load;
		const section = (wet: boolean, fraction: number) =>
			ring(count, (z, y, i) => {
				const grain = fibres[Math.min(i, count - i)]!;
				const line = 1 - wetLength * (0.72 + 0.19 * grain);
				const t = wet ? mix(line, 1, fraction) : fraction * line;
				const u = z * z;
				const cut = fan
					? 0.32 * u
					: kind === "filbert"
						? 0.33 * (1 - Math.sqrt(1 - u))
						: round
							? 0
							: 0.032 * u;
				const fray = wear * t * t;
				const notch =
					fray *
					(0.048 * u + 0.083 * grain ** 2 * Math.min(1, 6 * Math.abs(z)));
				const flare = 1 + fray * 0.25;
				const taper = round
					? 1 + 0.6 * t - (1.54 - 0.28 * wear) * t * t
					: 1 - 0.06 * t ** 4;
				const broad = w * taper * flare + (fan ? reach * 0.73 * t : 0);
				const high = round ? taper : (1 + 0.38 * u) * (1 - 0.84 * t ** 4);
				const ridge = (grain - 0.5) * (fan ? 0.53 : 0.25) * Math.sqrt(t);
				return [
					mouth - reach * t * (1 - cut - notch),
					h + y * d * high * (1 + 0.14 * fray + ridge),
					z * broad,
				];
			});
		const dry = solid();
		const rows = [0, 0.3, 0.6, 0.85, 1].map((t) => section(false, t));
		join(dry, rows);
		if (wetLength > 0) {
			const wet = solid();
			const painted = [
				rows.at(-1)!,
				...[0.45, 0.8, 1].map((t) => section(true, t)),
			];
			join(wet, painted);
			end(wet, painted.at(-1)!, -1);
			parts.push({ name: "paint", stuff: pigments[paint], shape: meshOf(wet) });
		} else end(dry, rows.at(-1)!, -1);
		parts.push({
			name: "bristles",
			stuff: hair === "light" ? "bristle" : "bristle-dark",
			shape: meshOf(dry),
		});
		return {
			parts,
			grips: {
				one: {
					palm: [grip, thick, 0],
					into: [0, -1, 0],
					along: [-1, 0, 0],
					about: thick,
				},
			},
			uses: { write: { at: [tip, h, 0] } },
		};
	},
});
