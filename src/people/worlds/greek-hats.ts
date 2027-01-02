import { add, dirOf, type P, type Skull, sub } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

const band: Pick<Shape, "sits" | "crown" | "open"> = {
	sits: [57, 72, 87],
	crown: [
		[0.004, 1.025],
		[0.009, 1.015],
	],
	open: true,
};

/** A fillet around the brow. The ornaments are solid, so their silhouettes survive a side view. */
function bandArt(all: Solids, h: Skull) {
	const base = (angle: number, high = 0, lift = 0.018) =>
		add(
			h.at(dirOf(73 - 14 * Math.cos((angle * Math.PI) / 180), angle), lift),
			[0, high, 0],
			h.big,
		);
	const sweep = (p: P[], w: number, strip: number, depth = w * 0.7) =>
		all.band(
			p,
			p.map(() => ({ wide: w * h.big, thick: depth * h.big, line: 0.48 })),
			strip,
			true,
		);
	const gem = (p: P, r: number, strip: number, stretch = 1) => {
		const points: P[] = [],
			uv: number[] = [];
		const steps = 10;
		for (const a of [-1.57, -0.74, 0, 0.74, 1.57])
			for (let i = 0; i < steps; i++) {
				const b = (-i * 2 * Math.PI) / steps;
				points.push(
					add(
						p,
						[
							Math.sin(b) * Math.cos(a),
							Math.sin(a) * stretch,
							Math.cos(b) * Math.cos(a),
						],
						r * h.big,
					),
				);
				uv.push(0.032 + 0.06 * strip, 0.24);
			}
		all.take(
			points,
			steps,
			uv,
			points.map(() => 0.48),
		);
	};
	const leaf = (a: P, b: P, bow: P, w: number, strip: number) => {
		const path = Array.from({ length: 8 }, (_, i) => {
			const t = i / 7;
			return add(add(a, sub(b, a), t), bow, 4 * t * (1 - t) * h.big);
		});
		all.lock(path, { wide: w, thick: w * 0.37, root: 0.18, full: 1.6, strip });
	};
	const rim = (w: number, strip: number, high: number, lift = 0.017) =>
		sweep(
			Array.from({ length: 49 }, (_, i) => base(i * 7.5, high, lift)),
			w,
			strip,
		);
	return { base, gem, leaf, sweep, rim };
}

const gilt = ["#a66823", "#ffe29b", "#1d827c", "#dda748"] satisfies NonNullable<
	Shape["accents"]
>;
function trident(all: Solids, h: Skull) {
	const { base, rim, sweep, gem, leaf } = bandArt(all, h);
	rim(0.028, 0, 0.003);
	rim(0.017, 3, 0.003, 0.023);
	rim(0.004, 1, -0.006, 0.026);
	const front = base(0, 0, 0.029);
	const place = (x: number, y: number, z = 0) => add(front, [x, y, z], h.big);
	// Three chased points, the outer pair growing from the same curved crosspiece.
	for (const s of [-1, 0, 1]) {
		const x = s * 0.046,
			y = s ? 0.073 : 0.109;
		const arm = [
			place(0, 0),
			place(x * 0.74, 0.021, -0.004),
			place(x, 0.038, -0.012),
			place(x, y - 0.012, -0.018),
		];
		if (!s) arm.splice(1, 1);
		sweep(arm, 0.018, 0);
		sweep(
			arm.map((p) => add(p, [0, 0, 0.005])),
			0.01,
			1,
		);
		const tip = place(x * 1.1, y + 0.019, -0.022);
		const spine = place(x, y - 0.014, -0.018);
		const outline = [
			place(x - 0.018, y - 0.023, -0.019),
			spine,
			place(x + 0.018, y - 0.023, -0.019),
			tip,
		];
		for (const face of [-1, 1]) {
			const peak = add(spine, [0, 0.005, face * 0.01], h.big);
			for (let j = 0; j < 4; j++) {
				const u = j < 2 ? 0.03 : j === 2 ? 0.21 : 0.09;
				all.plain(
					[outline[j]!, outline[(j + 1) % 4]!, peak],
					face > 0 ? [0, 1, 2] : [1, 0, 2],
					[u, 0.25, u, 0.25, u, 0.25],
					[1, 1, 0.3],
				);
			}
		}
	}
	for (const s of [-1, 1]) {
		for (let i = 0; i < 5; i++) {
			const a = s * (32 + i * 16);
			const root = base(a, -0.002, 0.024);
			const top = add(
				base(a + 18 * s, 0.076 - 0.004 * i),
				[s * 0.033, 0, -0.027],
				h.big,
			);
			leaf(root, top, [0.014 * s, 0, 0], 0.041, 3);
			leaf(add(root, [0, 0, 0.007]), top, [0.019 * s, 0, 0.005], 0.024, 2);
			gem(base(a, 0, 0.03), 0.008, 1);
		}
	}
	gem(place(0, 0.009, 0.01), 0.019, 0, 1.23);
	gem(place(0, 0.009, 0.016), 0.015, 2, 1.19);
	gem(place(-0.004, 0.016, 0.029), 0.004, 1);
}

/** A pair of branches winds inward from the temples. The ears of wheat grow in two ranks. */
function branches(
	all: Solids,
	h: Skull,
	style: "oak" | "grain" | "olive" | "moon" | "flame",
) {
	const { base, leaf, rim, sweep, gem } = bandArt(all, h);
	const wheat = style === "grain",
		oak = style === "oak";
	rim(oak ? 0.021 : 0.014, 0, 0);
	rim(0.005, 1, -0.006, 0.023);
	for (const s of [-1, 1]) {
		for (let i = 0; i < 9; i++) {
			const a = s * (7 + i * 17);
			const from = base(a, 0, 0.022);
			const size = (oak ? 0.078 : wheat ? 0.057 : 0.042) * (1 - 0.05 * i);
			const to = add(
				base(a + s * (oak ? 26 : 23), size, 0.012),
				[s * size * 0.33, 0, -0.012],
				h.big,
			);
			leaf(from, to, [0.009 * s, 0, 0.012], oak ? 0.044 : 0.026, 3);
			if (oak)
				leaf(add(from, [0, 0, 0.005]), to, [0.012 * s, 0, 0.016], 0.011, 1);
			if ((oak || wheat) && i < 6)
				leaf(
					base(a + 6 * s, 0, 0.018),
					base(a, 0.06 - i * 0.004, 0.014),
					[s * 0.005, 0.004, 0.01],
					0.026,
					1,
				);
			if (wheat && i < 4) {
				const grain = (t: number, dx: number) =>
					add(
						base(a, t * 0.071, 0.032),
						[s * (0.022 * t + dx), 0, -0.009 * t],
						h.big,
					);
				sweep([grain(0, 0), grain(1.14, 0)], 0.004, 3);
				for (let k = 0; k < 4; k++)
					for (const d of [-1, 1])
						leaf(
							grain(k * 0.18, 0),
							grain(k * 0.18 + 0.38, d * 0.015),
							[0, 0, 0.004],
							0.013,
							k % 2 ? 1 : 3,
						);
			}
			if (i < 6)
				gem(base(a, -0.002, 0.028), oak ? 0.009 : 0.006, i % 2 ? 1 : 2);
		}
	}
	if (style === "flame")
		for (const side of [-1, 1])
			leaf(
				base(0, 0, 0.024),
				base(side * 9, 0.047, 0.023),
				[side * 0.014, 0, 0.009],
				0.024,
				3,
			);
	if (style !== "moon") {
		gem(base(0, 0.004, 0.03), 0.015, 1, 1.2);
		gem(base(0, 0.004, 0.037), 0.011, 2, 1.28);
	}
}

/** A fan of gold quills with enamel eyes, rising from the rim of Hera's polos. */
function peacock(all: Solids, h: Skull, top: P) {
	const { gem, leaf, sweep } = bandArt(all, h);
	const place = (a: number, y: number, d = 0) =>
		add(top, [Math.sin(a) * (0.104 + d), y, (0.117 + d) * Math.cos(a)], h.big);
	for (let k = -5; k <= 5; k++) {
		const a = k * 0.266,
			high = 0.069 - 0.009 * Math.abs(k);
		const from = place(a, -0.067);
		const end = place(a * 1.27, high, -0.002);
		leaf(from, end, [0, 0, 0.009], 0.057, 0);
		leaf(place(a, -0.065, 0.008), end, [0, 0, 0.012], 0.044, 3);
		const y = high * 0.54 - 0.013;
		gem(place(a * 1.17, y, 0.012), 0.015, 1, 1.46);
		gem(place(a * 1.17, y, 0.018), 0.012, 2, 1.44);
		gem(place(a * 1.17, y, 0.024), 0.008, 0, 1.11);
		gem(place(a * 1.17, y + 0.007, 0.03), 0.003, 1);
	}
	sweep(
		Array.from({ length: 19 }, (_, k) => place((k - 9) * 0.17, -0.048, 0.013)),
		0.01,
		1,
	);
	for (const s of [-1, 1]) {
		const p = place(1.09 * s, -0.058, 0.007);
		for (let i = 0; i < 6; i++)
			gem(
				add(p, [0, -0.014 * i, 0.006 * i], h.big),
				i === 5 ? 0.012 : 0.007,
				i === 5 ? 2 : 1,
			);
	}
}

function shadowCrown(all: Solids, h: Skull, queen: boolean) {
	const { base, sweep, leaf, gem, rim } = bandArt(all, h);
	rim(0.031, 0, 0.006);
	rim(0.005, 1, -0.009, 0.027);
	for (let k = -7; k <= 7; k++) {
		const a = k * 23;
		const rise =
			(queen ? 0.092 : 0.118) * (k % 2 ? 0.71 : 1) * (1 - Math.abs(k) * 0.06);
		const tip = base(a, rise, 0.011);
		const foot = base(a, -0.01, 0.025);
		for (const s of [-1, 1]) {
			const corner = base(a + 12 * s, rise * 0.38, 0.017);
			const v = base(a, rise * 0.34, 0.034);
			all.plain(
				[foot, corner, tip, v],
				s > 0 ? [0, 1, 3, 1, 2, 3] : [0, 3, 1, 1, 3, 2],
				[0.03, 0.15, 0.03, 0.15, 0.03, 0.15, 0.03, 0.15],
				[1, 1, 1, 0],
			);
			sweep([foot, corner, tip], 0.006, 1);
		}
		if (k % 2 === 0) {
			leaf(base(a, 0.002, 0.035), tip, [0, 0, 0.012], 0.016, 3);
			gem(base(a, 0.021, 0.039), 0.013, 1, 1.38);
			gem(base(a, 0.021, 0.046), 0.01, 2, 1.45);
		}
	}
}

function shell(all: Solids, h: Skull) {
	const { base, gem, leaf, rim } = bandArt(all, h);
	rim(0.009, 3, 0.002);
	const root = base(0, -0.008, 0.023);
	for (let k = -4; k <= 4; k++) {
		const a = k * 0.25;
		leaf(
			root,
			add(root, [0.076 * Math.sin(a), 0.083 * Math.cos(a), -0.021], h.big),
			[0, 0, 0.017],
			0.025,
			k % 2 ? 1 : 3,
		);
	}
	for (let k = -9; k <= 9; k++)
		gem(base(k * 9, 0, 0.027), k === 0 ? 0.015 : 0.008, 1);
	for (const s of [-1, 1])
		for (let k = 0; k < 4; k++)
			leaf(
				base(s * (26 + 11 * k), 0.002, 0.02),
				base(s * (47 + 11 * k), 0.05, 0.016),
				[s * 0.008, 0, 0.009],
				0.029,
				2,
			);
}

function garland(all: Solids, h: Skull, fruit: boolean) {
	const { gem, leaf, base, rim } = bandArt(all, h);
	rim(0.016, 0, 0);
	for (let k = 0; k < 15; k++) {
		const a = k * 24;
		for (let i = -1; i <= 1; i++)
			leaf(
				base(a, 0, 0.025),
				base(a + 24 + i * 9, 0.046 + 0.012 * i, 0.03),
				[0.004, 0.009, 0.011],
				0.043,
				i === 0 ? 0 : 3,
			);
		if (fruit) {
			if (k % 3 === 1 || k % 3 === 2) continue;
			for (let j = 0; j < 3; j++)
				for (let n = 0; n < 3 - j; n++) {
					const b = a + (n - 1 + j / 2) * 9;
					gem(base(b, 0.022 - j * 0.017, 0.045), 0.012, 2);
					gem(base(b, 0.026 - j * 0.017, 0.055), 0.003, 1);
				}
		} else {
			const y = 0.012 + 0.012 * (k % 2);
			for (let j = 0; j < 6; j++) {
				const b = (Math.PI * j) / 3;
				leaf(
					base(a, y, 0.036),
					base(a + 12 * Math.cos(b), y + 0.032 * Math.sin(b), 0.046),
					[0, 0, 0.009],
					0.024,
					k % 2 ? 2 : 3,
				);
			}
			gem(base(a, y, 0.05), 0.01, 1);
		}
	}
}
export const greekHats = {
	oakDiadem: {
		...band,
		label: "金の樫の葉と青玉の冠",
		weave: "bronze",
		accents: ["#9b581b", "#ffeb94", "#193974", "#edae3f"],
		finish: (a, h) => branches(a, h, "oak"),
	},
	harvestWreath: {
		...band,
		label: "金の麦穂の冠",
		weave: "bronze",
		accents: ["#6c4821", "#ffe9a2", "#a84528", "#e7a142"],
		finish: (a, h) => branches(a, h, "grain"),
	},
	healerBand: {
		...band,
		label: "白い帯とオリーブの葉の冠",
		weave: "felt",
		accents: ["#fff4d3", "#efbe61", "#257875", "#6c823a"],
		finish: (a, h) => branches(a, h, "olive"),
	},
	sacredVeil: {
		...band,
		label: "火を飾った金の額帯とヴェール",
		weave: "bronze",
		accents: ["#b87932", "#ffdf81", "#b4351c", "#f6bb53"],
		finish: (a, h) => branches(a, h, "flame"),
	},
	pearlShell: {
		...band,
		label: "巻き貝と真珠の冠",
		weave: "bronze",
		accents: ["#b5674a", "#fff8e2", "#f8958a", "#f5c470"],
		finish: shell,
	},
	shadesCrown: {
		...band,
		label: "黒鉄と赤い石の冥王冠",
		weave: "bronze",
		accents: ["#31283c", "#babace", "#bb1b30", "#9b7b77"],
		finish: (a, h) => shadowCrown(a, h, false),
	},
	garnetCrown: {
		...band,
		label: "柘榴石を連ねた冥界の女王冠",
		weave: "bronze",
		accents: ["#581a35", "#edb965", "#e02338", "#faaf79"],
		finish: (a, h) => shadowCrown(a, h, true),
	},
	smithPilos: {
		label: "青銅の縁と鋲の付いたピロス帽",
		weave: "bronze",
		sits: [64, 82, 92],
		crown: [
			[0.025, 1.06],
			[0.048, 1.05],
			[0.135, 0.48],
			[0.153, 0.27],
			[0.158, 0],
		],
		even: true,
		lean: 0.027,
		ribbon: 0.02,
		accents: ["#823920", "#ffc478", "#c66537", "#452323"],
		finish(a, h) {
			const { base, gem, rim } = bandArt(a, h);
			rim(0.02, 2, -0.009);
			for (let k = -7; k <= 7; k++) gem(base(k * 24, -0.009, 0.03), 0.006, 1);
		},
	},
	tridentCrown: {
		...band,
		label: "三叉の矛と波頭の冠",
		weave: "bronze",
		accents: gilt,
		finish: trident,
	},
	polosVeil: {
		label: "ヴェールを垂らす高い冠",
		weave: "gold",
		sits: [52, 66, 80],
		crown: [
			[0.012, 1.06],
			[0.065, 1.14],
			[0.075, 1.2],
			[0.083, 1.18],
			[0.085, 0],
		],
		even: true,
		ribbon: 0.012,
		accents: ["#363256", "#fff2c2", "#188682", "#e9ad3d"],
		finish: peacock,
	},
	moonBand: {
		...band,
		label: "銀の三日月と葉の額飾り",
		accents: ["#69828f", "#ffffff", "#6dab9b", "#d7e7ee"],
		weave: "gold",
		finish(all, skull) {
			branches(all, skull, "moon");
			const at = skull.at(dirOf(56, 0), 0.034);
			for (const side of [-1, 1]) {
				const curve = Array.from({ length: 13 }, (_, i) => {
					const t = (i * Math.PI) / 18;
					return add(
						at,
						[side * 0.052 * Math.sin(t), 0.052 * (1 - Math.cos(t)), -i * 0.001],
						skull.big,
					);
				});
				all.lock(curve, { wide: 0.031, thick: 0.017, root: 1, strip: 3 });
			}
		},
	},
	flowerWreath: {
		...band,
		label: "六弁の花冠",
		weave: "felt",
		accents: ["#536f43", "#ffdc6a", "#fff4d6", "#e97682"],
		finish: (all, skull) => garland(all, skull, false),
	},
	vineWreath: {
		...band,
		label: "葡萄の房と蔓の冠",
		weave: "felt",
		accents: ["#33533a", "#e8b566", "#78235b", "#729747"],
		finish: (all, skull) => garland(all, skull, true),
	},
	wingedPetasos: {
		label: "翼を付けた旅帽ペタソス",
		weave: "felt",
		sits: [60, 76, 93],
		crown: [
			[0.015, 1.06],
			[0.056, 1.04],
			[0.086, 0.78],
			[0.099, 0.4],
			[0.104, 0],
		],
		brim: { wide: [0.052, 0.061, 0.063], fall: [0.09, 0.12, 0.28] },
		ribbon: 0.015,
		accents: ["#98411f", "#f7b844", "#fff3d6", "#d6913b"],
		finish(all, skull) {
			for (const side of [-1, 1]) {
				const root = skull.at(dirOf(66, 79 * side), 0.008);
				for (let j = 0; j < 5; j++) {
					const feather = Array.from({ length: 8 }, (_, i) => {
						const t = i / 7;
						return add(
							root,
							[
								side * (0.048 + j * 0.017) * t,
								(0.16 - 0.019 * j) * t - 0.016 * Math.sin(t * Math.PI),
								-0.076 * t,
							],
							skull.big,
						);
					});
					all.lock(
						feather.map((p) => add(p, [0, -0.006, -0.003])),
						{ wide: 0.048, thick: 0.014, root: 0.35, strip: 1 },
					);
					all.lock(feather, {
						wide: 0.041,
						thick: 0.016,
						root: 0.28,
						strip: 2,
					});
				}
			}
		},
	},
} satisfies Record<string, Shape>;
