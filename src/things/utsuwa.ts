import { bothSides, carried, colour, workshop, circle } from "./kit/japan";
import { thing } from "./kit/thing";
import type { Flat } from "../algorithms/solid";

export const utsuwa = thing({
	means:
		"Yayoi earthenware, a wooden mortar, a footed lacquer meal tray, lidded bowl, tea bowl or caddy, or hourglass drum",
	values: {
		kind: {
			means: "profile and purpose of the vessel",
			usual: "tsubo",
			of: [
				"tsubo",
				"kame",
				"takatsuki",
				"usu",
				"chawan",
				"chaire",
				"wan",
				"zen",
				"kotsuzumi",
				"otsuzumi",
			],
		},
		trim: colour,
		scale: {
			means: "overall scale of the vessel",
			usual: 1,
			least: 0.72,
			most: 1.4,
		},
		cover: {
			means: "lid of the bowl or tea caddy",
			usual: "on",
			of: ["on", "off"],
		},
	},
	make({ kind, trim, scale, cover }) {
		const { h, box, rod, turned, finish } = workshop();
		h.moved(
			() => {
				if (kind === "zen") {
					box(trim, [0, 0.075, 0], [0.416, 0.019, 0.338]);
					for (const s of bothSides) {
						box("lacquer", [0, 0.087, s * 0.164], [0.414, 0.024, 0.009]);
						box("lacquer", [s * 0.203, 0.087, 0], [0.01, 0.024, 0.338]);
						for (const t of bothSides)
							box(trim, [s * 0.163, 0.034, t * 0.12], [0.033, 0.068, 0.033]);
					}
				} else if (kind === "kotsuzumi" || kind === "otsuzumi") {
					const len = kind === "otsuzumi" ? 0.292 : 0.248,
						r = kind === "otsuzumi" ? 0.119 : 0.098;
					turned(
						"lacquer",
						[0, 0, 0],
						[
							[0, 0],
							[r * 0.79, 0.013],
							[0.031, len * 0.34],
							[0.029, len * 0.65],
							[r * 0.79, len - 0.013],
							[0, len],
						],
					);
					for (const y of [0, len - 0.011]) {
						rod("tan", [0, y, 0], [0, y + 0.011, 0], 2 * r, 2 * r, 26);
						rod(
							"cotton",
							[0, y - 0.001, 0],
							[0, y + 0.012, 0],
							r * 1.44,
							r * 1.44,
							26,
						);
					}
					for (let i = 0; i < 8; i++) {
						const a = (i * circle) / 8;
						for (const s of bothSides)
							rod(
								trim,
								[
									Math.sin(a) * r * 0.91,
									s < 0 ? 0.007 : len - 0.007,
									Math.cos(a) * r * 0.91,
								],
								[
									Math.sin(a + 0.34) * 0.044,
									len / 2,
									Math.cos(a + 0.34) * 0.044,
								],
								0.008,
							);
					}
					rod(trim, [0, len * 0.465, 0], [0, len * 0.535, 0], 0.093, 0.093, 20);
				} else if (kind === "usu") {
					turned(
						"walnut-up",
						[0, 0, 0],
						[
							[0, 0],
							[0.187, 0],
							[0.152, 0.249],
							[0.199, 0.487],
							[0.144, 0.487],
							[0.11, 0.338],
							[0.067, 0.291],
							[0, 0.277],
						],
						22,
					);
					for (const y of [0.049, 0.404])
						rod("bamboo", [0, y, 0], [0, y + 0.018, 0], 0.377, 0.374, 22);
				} else if (kind === "chawan" || kind === "wan") {
					const m = kind === "wan" ? trim : "green-glaze";
					turned(
						m,
						[0, 0, 0],
						[
							[0, 0],
							[0.032, 0],
							[0.032, 0.01],
							[0.046, 0.014],
							[0.063, 0.037],
							[0.068, 0.076],
							[0.062, 0.076],
							[0.056, 0.039],
							[0.044, 0.022],
							[0, 0.017],
						],
					);
					if (kind === "wan" && cover === "on") {
						turned(
							m,
							[0, 0.076, 0],
							[
								[0, 0],
								[0.068, 0],
								[0.065, 0.004],
								[0.042, 0.016],
								[0.016, 0.018],
								[0.018, 0.029],
								[0, 0.029],
							],
						);
						rod("gold", [0, 0.074, 0], [0, 0.077, 0], 0.137, 0.137, 24);
					}
				} else if (kind === "chaire") {
					turned(
						"lacquer",
						[0, 0, 0],
						[
							[0, 0],
							[0.028, 0],
							[0.035, 0.044],
							[0.03, 0.066],
							[0.021, 0.072],
							[0.021, 0.082],
							[0.017, 0.082],
							[0.017, 0.071],
							[0.024, 0.062],
							[0.026, 0.009],
							[0, 0.008],
						],
					);
					if (cover === "on")
						rod("stoneware", [0, 0.082, 0], [0, 0.089, 0], 0.047, 0.042, 20);
				} else {
					// The inside returns down to a closed foot so the vessel reads correctly from above.
					const footed = kind === "takatsuki",
						storage = kind === "tsubo";
					const section: Flat[] = footed
						? [
								[0, 0],
								[0.112, 0],
								[0.03, 0.11],
								[0.039, 0.156],
								[0.141, 0.2],
								[0.168, 0.251],
								[0.159, 0.251],
								[0.132, 0.21],
								[0.038, 0.169],
								[0, 0.169],
							]
						: storage
							? [
									[0, 0],
									[0.077, 0],
									[0.162, 0.128],
									[0.159, 0.206],
									[0.131, 0.256],
									[0.063, 0.318],
									[0.06, 0.376],
									[0.089, 0.41],
									[0.08, 0.411],
									[0.052, 0.379],
									[0.053, 0.31],
									[0.123, 0.25],
									[0.15, 0.203],
									[0.149, 0.13],
									[0.067, 0.016],
									[0, 0.016],
								]
							: [
									[0, 0],
									[0.068, 0],
									[0.137, 0.13],
									[0.144, 0.212],
									[0.111, 0.268],
									[0.146, 0.302],
									[0.136, 0.304],
									[0.101, 0.27],
									[0.134, 0.205],
									[0.126, 0.134],
									[0.061, 0.014],
									[0, 0.014],
								];
					turned("clay-red", [0, 0, 0], section, 32);
					const [y, r, step] = footed
						? [0.229, 0.16, 0.003]
						: storage
							? [0.168, 0.164, -0.0003]
							: [0.189, 0.145, 0.00055];
					for (let j = -1; j <= 1; j++) {
						const far = r + step * j;
						turned(
							"tan",
							[0, y + 0.007 * j, 0],
							[
								[far - 0.006, 0],
								[far, 0],
								[far, 0.003],
								[far - 0.006, 0.003],
							],
							32,
						);
					}
				}
			},
			([x, y, z]) => [x * scale, y * scale, z * scale],
		);
		return carried(finish(), 0.103 * scale);
	},
});
