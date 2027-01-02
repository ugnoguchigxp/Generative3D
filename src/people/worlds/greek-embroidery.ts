/** Embroidered borders, enamelled clasps and the belts that join the upper folds to the skirt. */
import type { Detail, TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { shade, type Pen, type Spot } from "../wear-paint";
import { sleeveEnd } from "../wear-sleeve";
import { across, brooch } from "./greek-trim";

type Needlework = Partial<
	Record<Detail, (p: Pen, cut: TopCut, ink: Inks) => void>
>;
const gold = "#efb847",
	light = "#ffeb9b",
	silver = "#ddedf5",
	bronze = "#874521",
	green = "#105755";

function cuff(p: Pen, cut: TopCut, ink: Inks) {
	const end = -sleeveEnd(cut.sleeve);
	across(p, end + 0.028, ink.line, 0.029);
	across(p, end + 0.028, ink.trim, 0.022);
	across(p, end + 0.028, ink.line, 0.009);
	for (let i = -7; i <= 7; i++) p.dot(i * 0.026, end + 0.028, 0.005, light);
}
export const greekSleeves: Needlework = { goldBelt: cuff };
function leaf(p: Pen, x: number, y: number, w: number, h: number, dye: string) {
	const dx = h * 0.22,
		dy = -w * 0.22;
	p.area(
		[
			[x, y],
			[x + w * 0.45 + dx, y + h * 0.45 + dy],
			[x + w, y + h],
			[x + w * 0.45 - dx, y + h * 0.45 - dy],
		],
		dye,
	);
}

function flower(p: Pen, x: number, y: number, r: number, dye: string) {
	for (let i = 0; i < 6; i++) {
		const a = (i * Math.PI) / 3;
		p.dot(
			x + 0.64 * r * Math.cos(a),
			y + 0.64 * r * Math.sin(a),
			r * 0.42,
			dye,
		);
	}
	p.dot(x, y, r * 0.46, bronze);
	p.dot(x, y, r * 0.28, light);
}

function feather(p: Pen, x: number, y: number, r: number) {
	for (const [scale, dy, dye] of [
		[1, 0, gold],
		[0.83, 0, "#238879"],
		[0.6, 0.15, light],
		[0.43, 0.2, "#2c3a66"],
	] as const)
		p.dot(x, y + dy * r, r * scale, dye);
}

const jewel = -0.125;
function disc(p: Pen, ground: string, metal = gold) {
	for (const [r, dye] of [
		[0.084, bronze],
		[0.076, metal],
		[0.069, light],
		[0.062, ground],
	] as const)
		p.dot(0, jewel, r, dye);
	for (let i = 0; i < 16; i++) {
		const a = (2 * Math.PI * i) / 16;
		p.dot(
			0.069 * Math.sin(a),
			jewel + 0.069 * Math.cos(a),
			0.004,
			i % 2 ? bronze : "#fff6d9",
		);
	}
}
function bolt(p: Pen, x: number, y: number, r: number, dye: string) {
	const points: Spot[] = [
		[-0.04, 1],
		[0.66, 1],
		[-0.06, 0.14],
		[0.53, 0.14],
		[-0.5, -1],
		[-0.1, -0.13],
		[-0.62, -0.13],
	];
	p.area(
		points.map(([a, b]) => [x + a * r, y + b * r]),
		dye,
	);
}
function flame(p: Pen, x: number, y: number, r: number) {
	for (const [t, dye] of [
		[1, gold],
		[0.71, "#e86029"],
		[0.43, light],
	] as const) {
		const fire: Spot[] = [
			[-0.15, -1],
			[-0.72, -0.46],
			[-0.6, 0.45],
			[-0.27, 0.04],
			[0.12, 1.25],
			[0.3, 0.26],
			[0.7, 0.54],
			[0.59, -0.54],
			[0.12, -1],
		];
		p.area(
			fire.map(([u, v]) => [x + u * r * t, y + r * (t * (v + 1) - 1)]),
			dye,
		);
	}
}
function wheat(p: Pen, x: number, y: number, h: number) {
	p.line(
		[
			[x, y],
			[x, y + h],
		],
		bronze,
		0.003,
	);
	for (const s of [-1, 1])
		for (let k = 0; k < 4; k++)
			leaf(
				p,
				x,
				y + h * (k * 0.18),
				s * h * 0.27,
				h * 0.29,
				k % 2 ? light : gold,
			);
}
function snake(p: Pen, x: number, y: number, r: number) {
	p.line(
		[
			[x, y - r],
			[x, y + r],
		],
		gold,
		0.005,
	);
	const turns: Spot[] = Array.from({ length: 36 }, (_, i) => [
		x + Math.sin(i * 0.33) * r * 0.45,
		y + (i / 35 - 0.5) * 1.52 * r,
	]);
	p.line(turns, light, 0.005);
	p.dot(x - 0.4 * r, y + 0.76 * r, r * 0.17, light);
	p.dot(x - 0.45 * r, y + 0.79 * r, r * 0.054, green);
}
function fruit(p: Pen, x: number, y: number, r: number) {
	p.dot(x, y, r, gold);
	p.dot(x, y, r * 0.86, "#b82545");
	for (const s of [-1, 0, 1]) {
		leaf(p, x, y + 0.65 * r, r * s * 0.63, r * 0.78, light);
		p.dot(x + s * 0.34 * r, y, r * 0.13, "#ffca96");
	}
}

type Stitch = (x: number, y: number, i: number) => void;
/** An outer and an inner selvedge frame a row of units round the whole hem. */
function hem(
	p: Pen,
	cut: TopCut,
	dark: string,
	thread: string,
	count: number,
	stitch: Stitch,
) {
	const y = cut.hem + 0.078;
	across(p, y, dark, 0.077);
	for (const s of [-1, 1]) {
		across(p, y + s * 0.06, thread, 0.007);
		across(p, y + s * 0.046, thread, 0.0025);
	}
	for (let i = 0; i < count; i++)
		stitch(((i - count / 2) * 0.972) / count, y, i);
}
function collar(p: Pen, ground: string, thread: string) {
	for (const s of [-1, 1]) {
		const strand: Spot[] = [
			[0, 1.291],
			[0.086 * s, 1.341],
			[0.132 * s, 1.467],
		];
		p.line(strand, thread, 0.047);
		p.line(strand, ground, 0.038);
		p.line(strand, thread, 0.004);
		brooch(p, s * 0.112, 1.38, 0.028, ground);
	}
}
function apronStripe(p: Pen, cut: TopCut, ground: string, thread: string) {
	const path: Spot[] = [
		[0, cut.hem + 0.15],
		[0, cut.waist!],
	];
	p.line(path, thread, 0.075);
	p.line(path, ground, 0.065);
	for (let k = 0; k < 8; k++) {
		const y = cut.hem + 0.212 + 0.097 * k;
		for (const s of [-1, 1]) leaf(p, 0, y, s * 0.032, 0.052, thread);
		p.dot(0, y, 0.008, thread);
	}
}

export const embroidery: Needlework = {
	goldBelt(p, cut, i) {
		const y = cut.waist!;
		across(p, y, i.line, 0.052);
		across(p, y, i.trim, 0.046);
		across(p, y, shade(i.colour, -0.29), 0.033);
		for (let k = -13; k <= 13; k++)
			p.dot(k * 0.036, y, k % 2 ? 0.009 : 0.005, light);
		brooch(p, 0, y, 0.051, i.colour);
	},
	thunder(p, c) {
		hem(p, c, "#302657", gold, 16, (x, y) => bolt(p, x, y, 0.036, light));
		disc(p, "#1a3167");
		bolt(p, 0, jewel, 0.052, light);
	},
	underworld(p, c) {
		hem(p, c, "#180f24", silver, 14, (x, y) => {
			p.area(
				[
					[x, y - 0.041],
					[x - 0.024, y],
					[x, y + 0.041],
					[x + 0.024, y],
				],
				silver,
			);
			p.dot(x, y, 0.014, "#b71d38");
		});
		disc(p, "#31192d", silver);
		for (const s of [-1, 1])
			p.line(
				[
					[s * 0.027, jewel + 0.04],
					[s * 0.027, jewel],
					[0, jewel - 0.015],
					[0, jewel - 0.053],
				],
				silver,
				0.006,
			);
		p.dot(0, jewel + 0.021, 0.013, "#e13e50");
	},
	serpentRod(p, c) {
		hem(p, c, green, gold, 14, (x, y) => {
			leaf(p, x - 0.026, y - 0.028, 0.052, 0.056, light);
			p.dot(x - 0.018, y + 0.021, 0.009, gold);
		});
		disc(p, green);
		snake(p, 0, jewel, 0.053);
	},
	ivy(p, c) {
		const mid = c.hem + 0.194;
		across(p, mid, "#da9949", 0.096);
		for (let k = -16; k <= 16; k++)
			for (let row = 0; row < 3; row++) {
				const x = 0.032 * k,
					y = mid + (row - 1) * 0.044 + Math.sin(k * 7 + row) * 0.016;
				p.dot(x, y, 0.014, "#4d291e");
				if ((k + row) % 2) p.dot(x + 0.005, y, 0.008, "#bc662d");
			}
		hem(p, c, "#381631", gold, 14, (x, y) =>
			leaf(p, x - 0.026, y - 0.032, 0.052, 0.064, "#c9d977"),
		);
		disc(p, "#3e1435");
		for (let j = 0; j < 3; j++)
			for (let k = 0; k < 3 - j; k++)
				p.dot(
					0.028 * (k - 1 + j / 2),
					jewel + 0.014 - j * 0.025,
					0.014,
					"#da86af",
				);
		for (const s of [-1, 1])
			leaf(p, 0, jewel + 0.03, s * 0.04, 0.018, "#aac963");
	},
	peacock(p, c) {
		collar(p, "#174d51", gold);
		apronStripe(p, c, "#163a44", gold);
		hem(p, c, "#13434b", gold, 14, (x, y) => feather(p, x, y, 0.028));
		for (let i = -5; i <= 5; i++) {
			const x = i * 0.034;
			const y = 1.235 + x * x * 3;
			p.bent([x, y], [x * 1.13, y + 0.075], [x, 1.394], gold, 0.004);
			feather(p, x, y, 0.018);
		}
		disc(p, "#14273c");
		feather(p, 0, jewel, 0.051);
	},
	harvest(p, c) {
		collar(p, "#58602c", gold);
		hem(p, c, "#585723", gold, 14, (x, y) => wheat(p, x, y - 0.034, 0.067));
		for (const s of [-1, 1])
			for (let k = 0; k < 3; k++)
				wheat(p, s * (0.108 + 0.035 * k), 0.216, 0.22 - k * 0.04);
		disc(p, "#4e5328");
		wheat(p, 0, jewel - 0.04, 0.081);
	},
	blossoms(p, c) {
		for (let i = -5; i <= 5; i++) {
			const x = i * 0.031;
			const y = 1.33 + 0.077 * (i / 5) ** 2;
			for (const s of [-1, 1]) leaf(p, x, y, 0.024 * s, -0.041, "#35613e");
			flower(p, x, y, 0.021, i % 2 ? "#ec6e71" : "#fff3d1");
		}
		hem(p, c, "#4b7950", light, 16, (x, y, k) => {
			flower(p, x, y, 0.028, k % 2 ? "#f39a8b" : "#fff7e8");
			p.bent(
				[x, y + 0.073],
				[x + 0.02, y + 0.16],
				[x, y + 0.226],
				"#54793a",
				0.003,
			);
			leaf(p, x + 0.01, y + 0.121, 0.029, 0.064, "#577d43");
			flower(p, x, y + 0.216, k % 2 ? 0.023 : 0.017, "#f7f4da");
		});
	},
	pomegranate(p, c) {
		collar(p, "#421732", gold);
		apronStripe(p, c, "#32142a", gold);
		hem(p, c, "#3b1934", gold, 12, (x, y) => fruit(p, x, y, 0.03));
		disc(p, "#321530");
		fruit(p, 0, jewel - 0.004, 0.042);
	},
	hearth(p, c) {
		collar(p, "#7b281b", light);
		for (let k = -2; k <= 2; k++) {
			const x = k * 0.047;
			p.line(
				[
					[x, 1.127],
					[x, 1.24 + Math.abs(x) * 0.66],
				],
				gold,
				0.005,
			);
			p.dot(x, 1.135, 0.012, light);
		}
		hem(p, c, "#722211", gold, 16, (x, y) => flame(p, x, y, 0.034));
		disc(p, "#64191a");
		flame(p, 0, jewel, 0.047);
	},
	seaFoam(p, c) {
		const ribbon = "#b44456";
		for (const s of [-1, 1]) {
			const curve: Spot[] = [
				[s * 0.14, 1.354],
				[s * 0.107, 1.259],
				[0, 1.107],
			];
			p.line(curve, gold, 0.016);
			p.line(curve, ribbon, 0.009);
			for (let k = 0; k < 12; k++) {
				const t = k / 11;
				p.dot(0.14 * s * t, 1.195 + 0.14 * t * t, 0.008, "#fffee8");
			}
		}
		for (let i = -6; i <= 6; i++) {
			const x = i * 0.074,
				y = c.hem + 0.195;
			p.bent([x - 0.037, y], [x, y - 0.124], [x + 0.037, y], ribbon, 0.009);
			p.dot(x, y - 0.026, 0.016, "#ffffeb");
		}
	},
	huntStrap(p) {
		const strap: Spot[] = [
			[-0.14, 1.45],
			[-0.11, 1.367],
			[0.115, 1.123],
		];
		p.line(strap, silver, 0.044);
		p.line(strap, "#4d3023", 0.034);
		for (let k = 0; k < 6; k++)
			p.dot(-0.105 + k * 0.04, 1.355 - k * 0.043, 0.009, silver);
		disc(p, "#123444", silver);
		p.dot(0, jewel, 0.049, silver);
		p.dot(0, jewel + 0.02, 0.04, "#123444");
	},
	herald(p, c) {
		for (const s of [-1, 1]) {
			for (let k = 0; k < 4; k++) {
				const y = 1.321 - 0.019 * k;
				const ray: Spot[] = [
					[0, y],
					[s * 0.082, y + 0.023],
					[s * (0.164 - k * 0.018), y + 0.059],
				];
				p.line(ray, bronze, 0.012);
				p.line(ray, gold, 0.008);
			}
			p.line(
				[
					[s * 0.124, 1.123],
					[s * 0.151, c.hem + 0.096],
				],
				"#24446a",
				0.018,
			);
		}
		disc(p, "#1e4264");
		for (let k = 0; k < 6; k++) {
			const a = (Math.PI * k) / 3;
			leaf(p, 0, jewel, Math.sin(a) * 0.055, Math.cos(a) * 0.055, light);
		}
	},
	forge(p, c) {
		for (const s of [-1, 1]) {
			const edge: Spot[] = [
				[s * 0.121, 1.478],
				[s * 0.089, 1.238],
				[s * 0.14, 1.096],
			];
			p.line(edge, "#331b18", 0.044);
			p.line(edge, "#ab5926", 0.03);
			p.line(edge, "#603220", 0.018);
			for (let j = 0; j < 5; j++)
				p.dot(s * (0.101 + j * 0.005), 1.29 + j * 0.036, 0.01, gold);
			brooch(p, s * 0.115, 1.333, 0.031, "#5e271a");
		}
		for (let i = -6; i <= 6; i++) {
			const x = i * 0.074;
			p.line(
				[
					[x, 1],
					[x, c.hem],
				],
				"#291519",
				0.006,
			);
			for (const y of [0.96, c.hem + 0.064]) p.dot(x + 0.037, y, 0.011, gold);
		}
		across(p, c.hem + 0.026, "#c26d32", 0.015);
		disc(p, "#422521");
		p.line(
			[
				[-0.028, jewel - 0.04],
				[0.02, jewel + 0.023],
			],
			gold,
			0.009,
		);
		p.line(
			[
				[-0.014, jewel + 0.043],
				[0.043, jewel + 0.003],
			],
			silver,
			0.019,
		);
	},
};
