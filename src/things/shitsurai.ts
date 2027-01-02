import { blindDrop } from "../algorithms/japan-tools";
import { bothSides, colour, opening, workshop } from "./kit/japan";
import { thing } from "./kit/thing";

export const shitsurai = thing({
	means:
		"Freestanding Japanese screens and outdoor standards: a curtained kicho, rolling bamboo blind, folding panels, long pennant, camp curtain or standing board shield",
	values: {
		kind: {
			means: "kind of partition or standard",
			usual: "kicho",
			of: ["kicho", "misu", "byobu", "hata", "jinmaku", "kaidate"],
		},
		trim: colour,
		open: opening,
		crest: {
			means: "embroidered device",
			usual: "plum",
			of: ["plum", "bars", "diamonds"],
		},
		panels: {
			means: "number of folding or hanging panels",
			usual: 4,
			least: 2,
			most: 6,
			whole: true,
		},
		scale: {
			means: "scale of the entire furnishing",
			usual: 1,
			least: 0.65,
			most: 1.3,
		},
	},
	make({ kind, trim, open, crest, panels, scale }) {
		const { h, box, rod, dot, crest: mark, finish } = workshop();
		h.moved(
			() => {
				const post = (x: number, high: number) => {
					box("lacquer", [x, high / 2, 0], [0.049, high, 0.049]);
					box("lacquer", [x, 0.035, 0], [0.128, 0.07, 0.51]);
					box("brass", [x, high - 0.056, 0], [0.052, 0.065, 0.052]);
				};
				if (kind === "kicho" || kind === "misu") {
					const height = kind === "kicho" ? 1.54 : 2.02,
						width = kind === "kicho" ? 1.63 : 2.14;
					for (const s of bothSides)
						post(s * (kind === "kicho" ? 0.49 : 1.026), height + 0.075);
					rod(
						"lacquer",
						[-width / 2 - 0.11, height, 0],
						[width / 2 + 0.11, height, 0],
						0.052,
					);
					for (const s of bothSides)
						rod(
							"brass",
							[s * (width / 2 + 0.065), height, 0],
							[s * (width / 2 + 0.13), height, 0],
							0.061,
						);
					if (kind === "kicho") {
						const w = width / panels;
						for (let i = 0; i < panels; i++) {
							const x = (i + 0.5) * w - width / 2;
							const bottom = 0.065 + 0.014 * Math.cos(i * 3),
								len = height - bottom;
							for (let j = 0; j < 8; j++) {
								const a = x - w / 2 + (w * (j + 0.5)) / 8,
									z = 0.036 + 0.008 * Math.sin((j * Math.PI) / 2);
								box(
									i % 2 ? "cotton" : "canvas",
									[a, bottom + len / 2, z],
									[w / 8 + 0.001, len, 0.014],
								);
							}
							box(trim, [x, bottom + 0.044, 0.052], [w - 0.006, 0.082, 0.011]);
							for (const s of bothSides) {
								box(
									trim,
									[x + s * w * 0.434, height / 2 + 0.044, 0.055],
									[0.014, height - 0.05, 0.012],
								);
								box(
									"gold",
									[x + s * w * 0.391, height / 2 + 0.044, 0.055],
									[0.006, height - 0.05, 0.012],
								);
							}
							for (let k = 0; k < 3; k++)
								mark(
									k === 1 ? trim : "brass",
									x,
									0.39 + k * 0.417,
									0.059,
									Math.min(w * 0.2, 0.068),
									crest,
								);
							box(trim, [x, height - 0.12, 0.066], [0.031, 0.31, 0.018]);
						}
					} else {
						const { radius, step, slats, drop } = blindDrop(height - 0.1, open);
						for (const y of slats)
							box(
								"bamboo",
								[0, height - y, 0.042],
								[width - 0.14, step * 0.82, 0.016],
							);
						rod(
							"beech",
							[-width / 2 + 0.046, height - drop, 0.05],
							[width / 2 - 0.046, height - drop, 0.05],
							2 * radius,
							2 * radius,
							18,
						);
						for (const x of [-0.929, -0.47, 0, 0.47, 0.929]) {
							const d = Math.abs(x) > 0.8 ? 0.096 : 0.023;
							box(trim, [x, height - drop / 2, 0.055], [d, drop, 0.012]);
							rod(
								trim,
								[x - d / 2, height - drop, 0.05],
								[x + d / 2, height - drop, 0.05],
								2 * radius + 0.006,
							);
						}
						for (const s of bothSides) {
							const x = s * 0.64;
							rod(
								"gold",
								[x, height, 0.065],
								[x, height - drop, 0.06 + radius],
								0.009,
							);
							rod(
								"lacquer-red",
								[x, height - drop, 0.06 + radius],
								[x, height - drop - 0.074, 0.06 + radius],
								0.011,
								0.037,
							);
						}
					}
					box(trim, [0, height - 0.041, 0.083], [width, 0.094, 0.032]);
				} else if (kind === "byobu") {
					const w = 0.52,
						angle = (1 - open) * 1.35 + 0.135;
					for (let i = 0; i < panels; i++) {
						const a = i % 2 ? -angle : angle;
						h.moved(
							() => {
								box("lacquer", [0, 0.78, 0], [w, 1.56, 0.034]);
								box("gold", [0, 0.78, 0.018], [w - 0.034, 1.524, 0.005]);
								box("cotton", [0, 0.78, 0.022], [w - 0.06, 1.48, 0.005]);
								// A branch runs through successive leaves.
								const branch = (q: number) => 0.46 + (0.68 * q) / panels;
								rod(
									"walnut",
									[-w / 2 + 0.03, branch(i), 0.027],
									[w / 2 - 0.03, branch(i + 1), 0.027],
									0.024,
									0.018,
								);
								for (const s of bothSides) {
									const y = branch(i + 0.5);
									rod(
										"walnut",
										[0, y, 0.028],
										[s * 0.142, y + 0.233, 0.031],
										0.012,
										0.006,
									);
									mark(trim, s * 0.142, y + 0.233, 0.037, 0.063, crest);
								}
							},
							([x, y, z]) => [
								(i - (panels - 1) / 2) * w * Math.cos(a) +
									x * Math.cos(a) -
									z * Math.sin(a),
								y,
								x * Math.sin(a) + z * Math.cos(a),
							],
						);
					}
				} else if (kind === "kaidate") {
					for (let i = -1; i <= 1; i++)
						box("walnut-up", [i * 0.208, 0.714, 0], [0.206, 1.428, 0.051]);
					for (const y of [0.22, 1.22]) {
						box("lacquer", [0, y, -0.046], [0.612, 0.067, 0.045]);
						for (const s of bothSides) dot("iron", s * 0.22, y, 0.027, 0.019);
					}
					rod("walnut", [0, 1.22, -0.065], [0, 0.02, -0.68], 0.057);
					mark("paper", 0, 0.95, 0.028, 0.17, crest);
				} else if (kind === "hata") {
					post(-0.33, 2.98);
					rod("bamboo", [-0.46, 2.84, 0], [0.38, 2.84, 0], 0.037);
					box(trim, [0, 1.8, 0.031], [0.59, 2.09, 0.015]);
					for (const y of [0.82, 2.77])
						box("gold", [0, y, 0.041], [0.59, 0.032, 0.006]);
					mark("paper", 0, 2.21, 0.044, 0.203, crest);
					for (let i = 0; i < 3; i++)
						box(trim, [0, 0.71 - i * 0.044, 0.031], [0.59, 0.023, 0.016]);
				} else {
					for (let i = 0; i <= panels; i++) post(i, 1.89);
					for (let i = 0; i < panels; i++) {
						rod("bamboo", [i, 1.77, 0], [i + 1, 1.77, 0], 0.045);
						box("cotton", [i + 0.5, 0.973, 0.04], [0.995, 1.608, 0.027]);
						for (const y of [0.22, 1.704])
							box(trim, [i + 0.5, y, 0.06], [0.996, 0.056, 0.014]);
						mark(trim, i + 0.5, 1, 0.057, 0.23, crest);
					}
				}
			},
			([x, y, z]) => [x * scale, y * scale, z * scale],
		);
		return finish();
	},
});
