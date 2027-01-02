/** Odin's spear. The outlines are in mm across and down from the point.
 * Both broad faces carry the eye, including when the spear changes hands. */
import {
	bent,
	drawn,
	meshOf,
	post,
	raised,
	solid,
	type Solid,
} from "../../algorithms/solid";
import type { Made, Part } from "./thing";

function relief(
	out: Solid,
	depth: number,
	path: string,
	bevel = 0,
	mirror = false,
) {
	for (const outline of drawn(path, 0.35)) {
		const edges = { bevel, edges: { cut: true } };
		raised(out, outline, [-depth, depth], edges);
		if (mirror)
			raised(
				out,
				outline.map((ring) => ring.map(([x, y]) => [-x, y] as const)),
				[-depth, depth],
				edges,
			);
	}
}

function wings(ink: Solid, blue: Solid, gold: Solid) {
	relief(
		ink,
		5,
		"M14 336L51 289L100 236L95 281L79 317L91 306L77 347L58 366L77 360L59 389L23 409L10 402Z",
		2,
		true,
	);
	relief(
		blue,
		6,
		"M30 342L95 248L89 282L72 314Z M24 368L83 317L72 342L48 364Z M24 392L67 366L54 385L22 404Z",
		0,
		true,
	);
	relief(
		gold,
		7,
		"M19 342L98 240L94 272L94 252L23 346Z M26 362L79 316L76 324L29 366Z M29 382L65 361L62 368L32 386Z",
		0,
		true,
	);
}

function eye(ink: Solid, gold: Solid, white: Solid, iris: Solid, pupil: Solid) {
	relief(gold, 12, "M0 286L47 326L36 370L0 408L-36 370L-47 326Z", 1);
	relief(ink, 13, "M0 294L41 328L31 367L0 400L-31 367L-41 328Z");
	relief(gold, 14.5, "M-40 345Q0 300 40 345Q0 390 -40 345Z", 1);
	relief(white, 16, "M-31 345Q0 319 31 345Q0 371 -31 345Z");
	post(iris, [0, 345, -17.5], [0, 345, 17.5], [26, 26], {
		sides: 16,
		bevel: 0.8,
	});
	post(pupil, [0, 345, -19], [0, 345, 19], [16, 16], { sides: 12, bevel: 0.6 });
	post(white, [4, 340, -20], [4, 340, 20], [6.8, 6.8], { sides: 8, bevel: 0 });
}

export function gungnir(long: number, held: number, shaft: number): Made {
	const end = long * 1000;
	const grip = end * (1 - held);
	const ink = solid(),
		blue = solid(),
		ice = solid(),
		silver = solid(),
		gold = solid();
	const white = solid(),
		iris = solid(),
		pupil = solid();
	// The blue facets meet at a raised gold ridge. All taper together towards the point.
	relief(
		silver,
		3,
		"M0 0L55 252L39 291L29 327L0 393L-29 327L-39 291L-55 252Z",
		2,
	);
	relief(ice, 6, "M0 0L38 244L29 285L0 340Z");
	relief(blue, 6, "M0 0L-38 244L-29 285L0 340Z");
	relief(gold, 9, "M0 7L9 229L0 303L-9 229Z", 1);
	relief(
		gold,
		8,
		"M-2 257L20 237V208H24V239L1 262Z M-2 288L26 266V272L1 293Z",
		0,
		true,
	);
	for (const out of [silver, ice, blue, gold])
		bent(out, ([x, y, z]) => [x, y, z * Math.min(1, 0.1 + y / 220)]);
	wings(ink, blue, gold);
	eye(ink, gold, white, iris, pupil);

	// Socket and the open lozenge just below the eye.
	relief(ink, 11, "M-23 357H23L15 463L15 503L0 526L-15 503L-15 463Z", 3);
	relief(gold, 14, "M0 386L12 417L0 454L-12 417Z M0 399L5 418L0 436L-5 418Z");
	relief(
		gold,
		12,
		"M-16 475L-14 473L0 486L14 473L16 475L2 488L16 501L14 503L0 490L-14 503L-16 501L-2 488Z",
	);
	const rod = (
		out: Solid,
		start: number,
		stop: number,
		wide: number,
		to = wide,
	) =>
		post(out, [0, start, 0], [0, stop, 0], [wide, to], {
			sides: 12,
			bevel: 0,
		});
	rod(ink, 474, grip - 118, 21, 24);
	rod(ink, grip + 118, end - 78, 25.5);
	rod(blue, end - 100, end - 76, 28);
	rod(silver, end - 76, end, 28, 2);
	const band = (at: number, length: number, wide = 32) =>
		rod(gold, at, at + length, wide);
	band(463, 10, 40);
	band(503, 10, 38);
	band(533, 20, 28);
	band(564, 12, 27);
	// Between the socket and the hand the spacing follows the length of the shaft.
	// Leave the widths of both pairs alone, even at the shortest setting.
	const space = (grip - 161 - 576 - 46 - 79) / (213 + 195 + 50);
	const firstPair = 576 + 213 * space;
	const secondPair = firstPair + 46 + 195 * space;
	band(firstPair, 24, 30);
	band(firstPair + 36, 10, 28);
	band(secondPair, 14);
	band(secondPair + 45, 34);
	band(grip - 161, 12, 30);
	band(grip - 130, 22);
	band(grip + 110, 22);
	band(grip + 148, 12, 30);
	band(end - 137, 10, 29);
	band(end - 112, 22);

	const wrap = solid();
	rod(wrap, grip - 118, grip + 118, shaft * 1000);
	const first = ink.position.length / 3;
	for (let i = -7; i <= 7; i++) {
		const at = grip + i * 15;
		post(ink, [0, at - 1, 0], [0, at + 1, 0], [26.8, 26.8], {
			sides: 12,
			bevel: 0,
		});
	}
	bent(ink, ([x, y, z]) => [x, y + 0.32 * x, z], first);

	// It rests on the broad collar and the band by the spike.
	const up = (mm: number) => (20 - (4 * (mm - 473)) / (end - 90 - 473)) / 1000;
	const part = (out: Solid, name: string, stuff: Part["stuff"]): Part => {
		bent(out, ([x, y, z]) => [y / 1000 - long / 2, up(y) + z / 1000, x / 1000]);
		return { name, stuff, shape: meshOf(out) };
	};
	const point = { at: [-long / 2, up(0), 0] as const };
	return {
		parts: [
			part(ink, "shaft", "ink"),
			part(blue, "head", "paint-blue"),
			part(ice, "facet", "lake-ice"),
			part(silver, "edge", "silver"),
			part(gold, "inlay", "gold"),
			part(white, "eye", "pearl"),
			part(iris, "iris", "leather"),
			part(pupil, "pupil", "black-glass"),
			part(wrap, "grip", "black-steel"),
		],
		grips: {
			one: {
				palm: [grip / 1000 - long / 2, up(grip) + shaft / 2, 0],
				into: [0, -1, 0],
				about: shaft,
				hangs: true,
			},
		},
		uses: { ready: point, slash: point },
	};
}
