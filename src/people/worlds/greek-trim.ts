/** Woven borders and the fastenings of a peplos, in the cloth's own coordinates. */
import type { Detail, TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { shade, type Pen, type Spot } from "../wear-paint";

const bright = "#ffedb0";
const metal = "#dca747";
const bronze = "#754520";
export function across(p: Pen, y: number, colour: string, width: number) {
	p.line(
		[
			[-0.5, y],
			[0.5, y],
		],
		colour,
		width,
	);
}
function border(p: Pen, cut: TopCut, ink: Inks) {
	const y = cut.hem + 0.05;
	for (const off of [-0.034, 0.034]) {
		across(p, y + off, ink.line, 0.012);
		across(p, y + off, ink.trim, 0.008);
	}
	return y;
}
export function brooch(
	p: Pen,
	x: number,
	y: number,
	radius: number,
	centre: string,
) {
	p.dot(x, y, radius, bronze);
	p.dot(x, y, radius * 0.92, metal);
	for (let k = 0; k < 12; k++) {
		const a = (k * Math.PI) / 6;
		p.dot(
			x + radius * 0.7 * Math.cos(a),
			y + radius * 0.7 * Math.sin(a),
			radius * 0.105,
			bright,
		);
	}
	p.dot(x, y, radius * 0.52, bronze);
	p.dot(x, y, radius * 0.42, centre);
	p.dot(x - radius * 0.12, y + radius * 0.16, radius * 0.11, bright);
}

/** Enamel recessed in the chest, a golden lyre with seven strings. */
function lyre(p: Pen, y: number) {
	const enamel = "#502127";
	p.dot(0, y, 0.078, bronze);
	p.dot(0, y, 0.073, bright);
	p.dot(0, y, 0.069, metal);
	p.dot(0, y, 0.062, enamel);
	for (let i = -3; i <= 3; i++)
		p.line(
			[
				[i * 0.0054, y - 0.031],
				[i * 0.007, y + 0.029],
			],
			bright,
			0.0015,
		);
	for (const s of [-1, 1]) {
		const a: Spot = [0, y - 0.037];
		const b: Spot = [s * 0.05, y - 0.035];
		const c: Spot = [s * 0.032, y + 0.035];
		p.bent(a, b, c, metal, 0.006);
		p.bent(a, b, c, bright, 0.0025);
		p.dot(c[0], c[1], 0.007, bright);
	}
	p.line(
		[
			[-0.04, y + 0.028],
			[0.04, y + 0.028],
		],
		bright,
		0.003,
	);
	p.line(
		[
			[-0.021, y - 0.029],
			[0.021, y - 0.029],
		],
		metal,
		0.006,
	);
}

type Badge = "lyre" | "trident" | "owl" | "spears";
function seal(p: Pen, glyph: Badge) {
	const y = -0.125;
	if (glyph === "lyre") return lyre(p, y);
	const field =
		glyph === "trident" ? "#08334b" : glyph === "owl" ? "#163344" : "#5d1c22";
	for (const [r, dye] of [
		[0.083, bronze],
		[0.075, metal],
		[0.069, bright],
		[0.064, field],
	] as const)
		p.dot(0, y, r, dye);
	for (let i = 0; i < 20; i++) {
		const a = (i * Math.PI) / 10;
		p.dot(0.071 * Math.cos(a), y + 0.071 * Math.sin(a), 0.003, bronze);
	}
	const stroke = (points: Spot[]) => {
		p.line(points, metal, 0.0056);
		p.line(points, bright, 0.0026);
	};
	if (glyph === "trident") {
		stroke([
			[0, y - 0.05],
			[0, y + 0.037],
		]);
		p.area(
			[
				[0, y + 0.057],
				[-0.013, y + 0.029],
				[0, y + 0.035],
				[0.013, y + 0.029],
			],
			bright,
		);
		for (const s of [-1, 1]) {
			stroke([
				[0, y - 0.014],
				[s * 0.026, y - 0.005],
				[s * 0.033, y + 0.011],
				[s * 0.033, y + 0.028],
			]);
			p.area(
				[
					[s * 0.033, y + 0.046],
					[s * 0.021, y + 0.018],
					[s * 0.045, y + 0.023],
				],
				bright,
			);
		}
	} else if (glyph === "spears") {
		for (const s of [-1, 1]) {
			stroke([
				[0.031 * s, y - 0.044],
				[-0.031 * s, y + 0.034],
			]);
			p.area(
				[
					[-0.041 * s, y + 0.042],
					[-0.036 * s, y + 0.016],
					[-0.017 * s, y + 0.031],
				],
				bright,
			);
		}
		brooch(p, 0, y, 0.024, "#b7331c");
	} else {
		for (const s of [-1, 1]) {
			p.area(
				[
					[0, y + 0.019],
					[s * 0.051, y + 0.04],
					[s * 0.042, y - 0.019],
					[0, y - 0.05],
				],
				metal,
			);
			p.dot(s * 0.022, y + 0.002, 0.021, bright);
			p.dot(s * 0.022, y + 0.002, 0.013, field);
			p.dot(s * 0.018, y + 0.007, 0.004, "#fff4ce");
		}
		p.area(
			[
				[0, y - 0.037],
				[-0.009, y - 0.012],
				[0.009, y - 0.012],
			],
			field,
		);
	}
}

function cuirass(p: Pen, cut: TopCut, ink: Inks, glyph: Badge) {
	const sea = glyph === "trident",
		war = glyph === "spears",
		owl = glyph === "owl";
	const leather = sea
		? "#12475b"
		: war
			? "#462020"
			: owl
				? "#153855"
				: "#8e2822";
	if (!owl) {
		// The long highlights fall over both plates, breaking where the metal turns under.
		const wash = p.on.createLinearGradient(p.x(-0.486), 0, p.x(0.486), 0);
		for (const [x, value] of [
			[0, -0.22],
			[0.044, 0.3],
			[0.054, 0.53],
			[0.065, 0.1],
			[0.096, 0],
			[0.149, -0.26],
			[0.19, -0.48],
			[0.225, -0.18],
			[0.28, -0.39],
			[0.366, -0.06],
			[0.412, 0.32],
			[0.486, -0.09],
		] as const)
			for (const s of [-1, 1])
				wash.addColorStop(0.5 + (s * x) / 0.972, shade(ink.colour, value));
		p.on.fillStyle = wash;
		p.on.fillRect(
			p.x(-0.5),
			p.y(1.51),
			p.x(0.5) - p.x(-0.5),
			p.y(cut.hem) - p.y(1.51),
		);
		for (const s of [-1, 1]) {
			const arc = (u: Spot, v: Spot, w: Spot, colour: string, thick: number) =>
				p.bent(
					[s * u[0], u[1]],
					[s * v[0], v[1]],
					[s * w[0], w[1]],
					colour,
					thick,
				);
			arc([0, 1.38], [0.072, 1.38], [0.09, 1.49], bronze, 0.014);
			arc([0, 1.38], [0.072, 1.38], [0.09, 1.49], bright, 0.007);
			arc([0.025, 1.24], [0.106, 1.189], [0.161, 1.281], bronze, 0.009);
			arc([0.025, 1.25], [0.106, 1.199], [0.161, 1.291], bright, 0.005);
			arc([0.045, 1.264], [0.107, 1.237], [0.148, 1.304], bronze, 0.003);
			if (!war && !sea)
				for (let k = 0; k < 4; k++) {
					const x = 0.071 + k * 0.018;
					const y = 1.258 + 0.003 * k * k;
					p.area(
						[
							[s * x, y],
							[s * (x - 0.015), y + 0.012],
							[s * (x - 0.018), y + 0.034],
							[s * (x - 0.001), y + 0.022],
						],
						bright,
					);
				}
			arc([0.14, 1.203], [0.095, 1.14], [0.07, 1.026], bronze, 0.008);
			arc([0.13, 1.203], [0.085, 1.14], [0.06, 1.026], bright, 0.004);
			for (const y of [1.17, 1.094]) {
				arc([0.004, y], [0.04, y - 0.02], [0.079, y + 0.002], "#aa5e1c", 0.006);
				arc(
					[0.007, y - 0.01],
					[0.04, y - 0.03],
					[0.075, y - 0.008],
					bright,
					0.003,
				);
			}
			// A riveted shoulder strap, and the seam where breastplate meets backplate.
			for (const [dye, wide] of [
				[bronze, 0.037],
				[ink.colour, 0.032],
				[bright, 0.021],
			] as const)
				p.line(
					[
						[0.12 * s, 1.48],
						[0.112 * s, 1.359],
					],
					dye,
					wide,
				);
			if (glyph === "lyre") brooch(p, s * 0.112, 1.356, 0.033, "#862821");
			p.line(
				[
					[0.243 * s, 1.02],
					[0.243 * s, 1.3],
				],
				bronze,
				0.012,
			);
			for (let k = 0; k < 5; k++)
				brooch(p, s * 0.243, 1.052 + k * 0.044, 0.012, bright);
		}
	}
	if (sea || owl || war)
		for (const s of [-1, 1]) {
			// The collar spreads from the central fastening to the shoulder.
			const wing = (x: number, y: number): Spot => [s * x, y];
			for (let k = 0; k < 5; k++) {
				const x = 0.084 + 0.018 * k,
					y = 1.3 + 0.014 * k;
				const row: Spot[] = [
					wing(0.016, 1.244 - 0.011 * k),
					wing(0.077, 1.257 - 0.008 * k),
					wing(x, y),
					wing(x + 0.012, y + 0.022),
				];
				p.line(row, bronze, 0.014);
				p.line(row, war ? "#7f2b23" : metal, 0.01);
				p.line(row, sea ? "#bdf5ea" : bright, 0.003);
			}
			const neck: Spot[] = [
				wing(0.014, 1.34),
				wing(0.072, 1.38),
				wing(0.101, 1.46),
			];
			p.line(neck, bronze, 0.012);
			p.line(neck, bright, 0.006);
			brooch(
				p,
				0.122 * s,
				1.366,
				0.034,
				sea ? "#1a8e97" : war ? "#981e21" : "#2c5780",
			);
			if (war)
				for (let i = 0; i < 3; i++)
					p.line(
						[wing(0.09, 1.12 + i * 0.028), wing(0.142, 1.17 + i * 0.028)],
						"#592d23",
						0.008,
					);
			if (sea)
				for (let i = 0; i < 3; i++) {
					const y = 1.058 + i * 0.055;
					p.bent(
						wing(0, y),
						wing(0.071, y - 0.026),
						wing(0.148, y + 0.055),
						"#12475b",
						0.014,
					);
					p.bent(
						wing(0, y + 0.01),
						wing(0.071, y - 0.016),
						wing(0.148, y + 0.065),
						"#85ece6",
						0.006,
					);
				}
		}
	if (sea || owl) {
		const glint = sea ? "#ffdf88" : "#95dcd9";
		const centre = sea ? "#ce862d" : "#31747a";
		p.area(
			[
				[0.195, -0.05],
				[0.305, -0.05],
				[0.305, -0.18],
				[0.195, -0.18],
			],
			sea ? "#874321" : "#173c49",
		);
		p.area(
			[
				[0.215, -0.054],
				[0.285, -0.054],
				[0.285, -0.157],
				[0.215, -0.157],
			],
			centre,
		);
		p.line(
			[
				[0.215, -0.152],
				[0.285, -0.152],
			],
			glint,
			0.006,
		);
		p.dot(0.25, -0.116, 0.012, glint);
	}
	seal(p, glyph);
	// Bronze-bound leather tongues over the upper edge of the chiton.
	const waist = 1.015;
	across(p, 0.906, shade(leather, -0.48), 0.087);
	// Every strip shares the same riveted face on a spare part of the body chart.
	const strip: Spot[] = [
		[0, 0.645],
		[0, 0.46],
	];
	p.line(strip, bronze, 0.04);
	p.line(strip, bright, 0.033);
	p.line(strip, leather, 0.026);
	p.line(
		[
			[0, 0.62],
			[0, 0.516],
		],
		glyph === "lyre" ? "#b74727" : shade(leather, 0.15),
		0.019,
	);
	brooch(p, 0, 0.48, 0.02, bright);
	across(p, waist - 0.011, bronze, 0.04);
	across(p, waist - 0.011, bright, 0.032);
	across(p, waist - 0.011, ink.colour, 0.025);
	for (let k = -12; k <= 12; k++) p.dot(k * 0.04, waist - 0.011, 0.007, bronze);
	brooch(p, 0, waist - 0.011, 0.043, sea || owl ? leather : "#862821");
}

export const greekFronts: Partial<
	Record<Detail, (p: Pen, cut: TopCut, ink: Inks) => void>
> = {
	lyrePlate: (p, c, i) => cuirass(p, c, i, "lyre"),
	tridentPlate: (p, c, i) => cuirass(p, c, i, "trident"),
	spearPlate: (p, c, i) => cuirass(p, c, i, "spears"),
	aegisBoss: (p, c, i) => cuirass(p, c, i, "owl"),
	meander(p, cut, ink) {
		const y = border(p, cut, ink);
		const turns: Spot[] = [];
		for (let k = 0; k < 16; k++) {
			const x = k / 16 - 0.5;
			for (const [u, v] of [
				[0, -2],
				[0, 2],
				[4, 2],
				[4, 0],
				[2, 0],
				[2, -2],
				[6, -2],
			] as const)
				turns.push([x + u / 96, y + v * 0.01]);
		}
		p.line(turns, ink.trim, 0.008);
	},
	waveEdge(p, cut, ink) {
		const y = border(p, cut, ink);
		for (let k = -6; k < 6; k++) {
			const x = k / 12;
			const wave: Spot[] = [[x, y - 0.02]];
			for (let n = 0; n <= 24; n++) {
				const t = n / 24;
				const a = Math.PI * (t * 2.1 - 0.8);
				wave.push([
					x + 0.05 + (0.032 - 0.025 * t) * Math.sin(a),
					y + (0.026 - 0.02 * t) * Math.cos(a),
				]);
			}
			p.line(wave, ink.trim, 0.008);
		}
	},
	peplosPins(p, _, ink) {
		for (const s of [-1, 1]) brooch(p, s * 0.129, 1.383, 0.026, ink.fold);
	},
	shellPins(p) {
		for (const x of [-0.13, 0.13]) {
			for (let k = -4; k <= 4; k++) {
				const a = k * 0.235;
				const ray: Spot[] = [
					[x, 1.354],
					[x + 0.036 * Math.sin(a), 1.36 + 0.043 * Math.cos(a)],
				];
				p.line(ray, metal, 0.013);
				p.line(ray, bright, 0.007);
			}
			p.dot(x, 1.354, 0.011, bronze);
			p.dot(x, 1.356, 0.009, "#fff9ea");
		}
	},
};
