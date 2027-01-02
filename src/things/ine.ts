import { gatheredRice, strungCash } from "../algorithms/japan-tools";
import { carried, workshop } from "./kit/japan";
import { thing } from "./kit/thing";

export const ine = thing({
	means:
		"A hand-carried bundle of harvested ears of rice, wicker basket of grain, or a string of pierced coins",
	values: {
		kind: {
			means: "form of the harvest or payment",
			usual: "rice",
			of: ["rice", "basket", "cash"],
		},
		count: {
			means: "number of stems or coins",
			least: 6,
			most: 50,
			whole: true,
			usual: 22,
		},
		sag: {
			means: "curvature of the cord through the coins",
			least: 0,
			most: 1,
			usual: 0.56,
		},
	},
	make({ kind, count, sag }, rand) {
		const { h, box, rod, turned, finish } = workshop();
		if (kind === "cash") {
			const pieces = strungCash(count, sag);
			for (const [i, { a, x, y }] of pieces.entries()) {
				h.moved(
					() => {
						// Leave a square opening for the string.
						for (const s of [-1, 1]) {
							box(
								i % 4 ? "brass" : "slate-green",
								[0, s * 0.0088, 0],
								[0.0034, 0.0096, 0.017],
							);
							box(
								i % 4 ? "brass" : "slate-green",
								[0, 0, s * 0.0089],
								[0.0034, 0.008, 0.01],
							);
							rod(
								"brass",
								[0, s * 0.011, -0.006],
								[0, s * 0.006, -0.011],
								0.005,
							);
							rod("brass", [0, s * 0.011, 0.006], [0, s * 0.006, 0.011], 0.005);
						}
					},
					([u, v, w]) => [
						x + u * Math.cos(a) - v * Math.sin(a),
						y + u * Math.sin(a) + v * Math.cos(a),
						w,
					],
				);
				const next = pieces[i + 1];
				if (next) rod("lace", [x, y, 0], [next.x, next.y, 0], 0.004);
			}
			const end = pieces.at(-1)!;
			for (const s of [-1, 1])
				rod("lace", [s * end.x, end.y, 0], [0, end.y + 0.044, 0], 0.004);
		} else {
			const basket = kind === "basket";
			if (basket) {
				turned(
					"mat-weave",
					[0, 0, 0],
					[
						[0, 0],
						[0.094, 0],
						[0.145, 0.116],
						[0.14, 0.116],
						[0.09, 0.008],
						[0, 0.008],
					],
				);
				turned(
					"walnut",
					[0, 0, 0],
					[
						[0.137, 0.102],
						[0.148, 0.106],
						[0.15, 0.12],
						[0.14, 0.12],
					],
				);
			}
			for (const line of gatheredRice(count, Math.floor(rand() * 1e6))) {
				h.moved(
					() => {
						rod("bamboo", line(0), line(0.58), 0.0028, 0.0028, 4);
						for (let j = 0; j < 7; j++) {
							const a = line(0.58 + 0.06 * j),
								b = line(0.64 + 0.06 * j);
							rod(j % 3 ? "gold" : "rubber", a, b, 0.008, 0.005, 4);
						}
					},
					([x, y, z]) => [x * (basket ? 1.9 : 1), y, z * (basket ? 1.9 : 1)],
				);
			}
			if (!basket) rod("tan", [0, 0.066, 0], [0, 0.086, 0], 0.034, 0.036, 14);
		}
		return carried(finish(), kind === "cash" ? 0.06 : 0.077);
	},
});
