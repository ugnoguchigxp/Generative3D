import type { Mesh } from "../mesh";
import { noise2 } from "../value-noise";
import { behindOf, edgeOf } from "./cliff";
import { faceAt, under } from "./faces";
import { brinks, G } from "./flow";
import type { WaterfallForm } from "./kinds";
import { type Foot, footOf } from "./pool";
import { type Column, columnsOf, sheet } from "./sheet";

/** How uneven its seam is for that, by how deep the water would be if all of it had some. */
const THREADS = 7;

/** Water that comes out of the cliff itself, along both banks and under the lip: hundreds of threads where its seam lies low. */
export type Springs = {
	form: WaterfallForm;
	columns: Column[];
	foot: Foot[];
	sheet: Mesh;
};

/** `most`: how much comes over a metre of the lip where the most of it does. */
export function springsOf(
	form: WaterfallForm,
	most: number,
	seed: number,
): Springs | undefined {
	const { springs } = form;
	if (!springs) return undefined;
	const { below, flow, over, ragged } = springs;
	const line = edgeOf(form, form.fine, 0).filter(
		({ off }) => off >= -over[0] && off <= over[1],
	);
	if (line.length < 4) return undefined;
	const from = line[0]!.u;
	const own: WaterfallForm = {
		...form,
		high: form.high - below,
		flow,
		ragged,
		notches: [],
		fan: 0,
	};
	const along = line.map((it) => ({ ...it, u: it.u - from }));
	// (About half of the seam is dry, however much comes: so there are threads, and not one sheet.)
	const long = along.at(-1)!.u;
	const even = ((flow / long) ** 2 / G) ** (1 / 3);
	const { brinks: seeps } = brinks(
		along,
		{ ...own, ragged: [THREADS * even, ragged[1]] },
		seed + 17,
	);
	// (No thread of it ends as if it were cut.)
	const places = seeps.map((it, i) => {
		const near = seeps.slice(Math.max(0, i - 2), i + 3);
		return { ...it, q: near.reduce((sum, { q }) => sum + q, 0) / near.length };
	});
	// (It starts as far out as any of its rock stands, so that it falls clear of that.)
	const back = behindOf(form) * 0.2;
	const columns = columnsOf(along, places, (i) => {
		const it = along[i]!;
		const wave = ragged[1] * 6;
		const seam =
			ragged[0] *
			(0.7 * noise2(it.u / wave, 1.5, seed + 23) +
				0.3 * noise2(it.u / ragged[1], 4.5, seed + 29) -
				0.5);
		const [first, ...rest] = under(
			faceAt(form, it, Math.abs(it.off)),
			own.high + seam,
		);
		return [[first![0] - back, first![1]], ...rest];
	});
	return {
		form: own,
		columns,
		foot: footOf(columns, own.high, most),
		sheet: sheet(columns, own, Infinity, {
			river: false,
			threads: 4,
			clings: 0.8,
		}),
	};
}
