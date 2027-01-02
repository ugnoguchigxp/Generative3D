import { bale, cover, serve, bolts, loading } from "./wares";
import type { Of } from "../../house/pieces";
import type { V } from "../../vector";
import { randomOf } from "../../random";
import { type Trade, sides } from "./index";
import {
	Kit,
	wood,
	beam,
	cedar,
	rope,
	plaster,
	dark,
	dye,
	brass,
	stone,
	metal,
	column,
} from "./kit";
import { roof } from "./roof";
import { lattice } from "./halls";
import { basket, logs, tools } from "./work";

const cloth = [0x97412e, 0x456674, 0xb58244, 0x50645a, 0xc9ae80, 0x713b32];
const fabric = (i: number) =>
	dye(cloth[i % cloth.length]!, "cloth", 1 + (i % 4));
const mark = { wine: 0, grain: 1, silk: 2, pottery: 3 };
export function arcade(bays: number, style = 0) {
	const extra = style * 0.18,
		lift = style * 0.412;
	const eave = 2.97 + lift;
	const k = new Kit(),
		w = bays * 3;
	k.block(stone, 0, 0.093, -extra / 2, w + 0.23, 0.187, 4.12 + extra);
	k.block(wood, 0, 0.189, -extra / 2, w + 0.21, 0.046, 4 + extra);
	k.block(plaster, 0, 1.47 + lift / 2, -1.86 - extra, w, 2.58 + lift, 0.27);
	for (const i of sides) {
		const shift = i < 0 ? extra : 0;
		k.block(wood, 0, 2.617, i * 1.802 - shift, w + 0.42, 0.233, 0.246);
		k.block(beam, 0, 2.78 + lift, i * 1.9 - shift, w + 0.74, 0.119, 0.236);
		k.block(beam, 0, 0.426, (i < 0 ? -2.012 : -1.714) - extra, w, 0.18, 0.085);
		const end = k.local((i * w) / 2, 0, -extra / 2, (i * Math.PI) / 2);
		end.block(plaster, 0, 1.48 + lift / 2, 0, 3.65 + extra, 2.54 + lift, 0.18);
		lattice(end, 0, 1.77, 0.102, 2.33, 0.718);
		for (const x of [-1.37, 0, 1.37])
			end.block(beam, x, 1.471 + lift / 2, 0.096, 0.12, 2.52 + lift, 0.175);
		end.block(wood, 0, 0.474, 0.137, 3.65 + extra, 0.134, 0.132);
	}
	for (let i = 0; i <= bays; i++) {
		const x = 3 * i - w / 2;
		column(k, x, 1.819, 0.212, 2.504, 0.203, wood);
		k.block(
			beam,
			x,
			1.478 + lift / 2,
			-1.922 - extra,
			0.19,
			2.535 + lift,
			0.24,
		);
		if (lift) {
			k.block(wood, x, 2.697 + lift / 2, 1.819, 0.167, lift + 0.067, 0.211);
			if (i < bays) {
				k.block(dark, x + 1.5, 2.697 + lift / 2, 1.757, 2.86, lift, 0.14);
				lattice(k, x + 1.5, 2.697 + lift / 2, 1.889, 2.66, lift - 0.095);
			}
		}
		k.block(cedar, x, 2.59 + lift, -extra / 2, 0.149, 0.19, 4.812 + extra);
		for (const j of sides)
			if (i + j >= 0 && i + j <= bays)
				k.rod(
					wood,
					[x, 2.149, 1.836],
					[x + 0.55 * j, 2.554, 1.836],
					0.071,
					0.102,
				);
		if (i < bays && (i === 1 || i === bays - 2)) {
			const f = k.local(x + 1.5, 0, -2 - extra, Math.PI);
			loading(f, i === 1 ? -1 : 1);
			for (let t = -4; t <= 4; t++)
				f.block(
					t % 2 ? wood : cedar,
					t * 0.164,
					1.316,
					0.061,
					0.16,
					2.21,
					0.085,
				);
			for (const y of [0.49, 2.18])
				f.block(beam, 0, y, 0.12, 1.61, 0.114, 0.06);
			for (const j of sides)
				f.block(dark, j * 0.773, 1.336, 0.088, 0.091, 2.29, 0.13);
		} else if (i < bays && i % 2 === 0)
			lattice(
				k.local(x + 1.5, 0, -2 - extra, Math.PI),
				0,
				1.947,
				0.033,
				1.364,
				0.588,
			);
	}
	const cap = k.local(0, 0, -extra / 2);
	cap.block(beam, 0, 2.827 + lift, 0, w + 0.86, 0.146, 4.82 + extra);
	roof(
		cap,
		w + 1.38,
		5.57 + extra,
		eave,
		[1.34, 1.12, 1.63][style]!,
		Math.max(0.7, w - [3.1, 4.035, 1.37][style]!),
	);
	return k.part;
}
function awning(k: Kit, col: Of, variant: number) {
	const start = 2.68,
		end = 2.214 + 0.154 * variant,
		reach = 0.973 - variant * 0.221;
	const lip = (x: number, t: number): V => [
		x,
		start +
			(end - start) * t -
			0.082 * Math.sin(Math.PI * t) -
			0.034 * Math.cos(x * 1.15),
		1.91 + reach * t,
	];
	const n = 16;
	for (let i = 0; i < n; i++) {
		const a = (i / n - 0.5) * 2.728,
			b = ((i + 1) / n - 0.5) * 2.728;
		for (let j = 0; j < 3; j++)
			k.face(
				col,
				lip(a, j / 3),
				lip(a, (j + 1) / 3),
				lip(b, (j + 1) / 3),
				lip(b, j / 3),
				[j / 3, a],
			);
		const drop = (x: number): V => [
			x,
			end - 0.152 - 0.051 * Math.cos(x * 3.1),
			1.918 + reach + 0.019 * Math.cos(x * 12),
		];
		k.face(col, drop(a), drop(b), lip(b, 1), lip(a, 1), [a, 0]);
		k.rod(rope, drop(a), drop(b), 0.012);
		const trim = (x: number): V => [x, drop(x)[1] + 0.048, drop(x)[2] + 0.004];
		k.rod(rope, trim(a), trim(b), 0.009);
		if (!(i % 2)) {
			const t = drop(a);
			k.pole(rope, t, [a, t[1] - 0.054, t[2]], 0.012, 5);
			k.pole(col, [a, t[1] - 0.048, t[2]], [a, t[1] - 0.123, t[2]], 0.028, 6);
		}
	}
	for (const i of sides) {
		const x = i * 1.37;
		k.pole(cedar, [x, 2.512, 1.789], [x, end, 1.947 + reach], 0.045);
		k.pole(rope, [x, 2.699, 1.831], [x, end, 1.947 + reach], 0.016);
	}
	k.pole(beam, [-1.412, end, 1.89 + reach], [1.412, end, 1.89 + reach], 0.042);
}
function counter(k: Kit, height: number) {
	const leg = 1.018,
		legWidth = 0.091,
		shelf = 0.336,
		thick = 0.055;
	for (const i of sides) {
		for (const j of sides)
			k.block(
				wood,
				leg * i,
				(height + 0.212) / 2,
				1.372 + 0.261 * j,
				legWidth,
				height - 0.212,
				0.09,
			);
		k.block(cedar, i * leg, 0.362, 1.372, 0.094, 0.081, 0.643);
	}
	k.block(cedar, 0, height - 0.042, 1.372, 2.25, 0.084, 0.728);
	k.block(wood, 0, height - 0.124, 1.645, 2.09, 0.112, 0.072);
	k.block(cedar, 0, shelf, 1.372, 2.108, thick, 0.602);
	for (let i = -4; i <= 4; i++)
		k.block(brass, i * 0.241, height - 0.12, 1.691, 0.023, 0.022, 0.02);
	return {
		top: height,
		lower: shelf + thick / 2,
		width: leg * 2 - legWidth,
		under: height - 0.084,
	};
}
function bins(k: Kit, y: number, v: number) {
	const r = randomOf(351, v);
	for (let i = -1; i <= 1; i++) {
		const x = i * 0.71;
		k.lathe(
			cedar,
			[x, y, 1.375],
			[
				[0.2, 0],
				[0.297, 0.196],
				[0.296, 0.215],
				[0.269, 0.215],
				[0.264, 0.19],
			],
			18,
		);
		for (const h of [0.045, 0.156]) {
			const radius = 0.2 + h * 0.5;
			k.lathe(
				beam,
				[x, y + h, 1.375],
				[
					[radius, 0],
					[radius + 0.009, 0.017],
				],
				18,
			);
		}
		const grain = dye([0xc09149, 0xe7c781, 0xa45833][i + 1]!, "rubble");
		k.lathe(
			grain,
			[x, y + 0.18, 1.375],
			[
				[0.275, 0],
				[0.18, 0.09],
				[0.04, 0.14],
				[0, 0.14],
			],
			16,
		);
		for (let t = 0; t < 30; t++) {
			const a = r() * 6.28,
				d = 0.235 * r();
			k.block(
				grain,
				x + Math.cos(a) * d,
				y + 0.33 - d * 0.55,
				1.375 + Math.sin(a) * d,
				0.018,
				0.024,
				0.024,
			);
		}
	}
	k.rod(rope, [0.67, y + 0.18, 1.31], [0.844, y + 0.49, 1.43], 0.034, 0.027);
}
function silks(k: Kit, y: number, v: number) {
	for (let i = -1; i <= 1; i++) {
		const count = 3 + ((i + v + 4) % 3);
		for (let j = 0; j < count; j++) {
			const s = k.local(
				0.708 * i,
				y + 0.114 * j,
				1.379,
				0.048 * Math.sin(i * 8 + j),
			);
			const c = fabric(2 * i + j + v + 6);
			s.block(c, 0, 0.057, 0, 0.622, 0.114, 0.528);
			s.pole(c, [-0.311, 0.057, 0.264], [0.311, 0.057, 0.264], 0.114);
			for (const sign of sides)
				s.block(rope, 0.213 * sign, 0.057, 0.031, 0.021, 0.118, 0.59);
		}
	}
}
function bowls(k: Kit, y: number, v: number) {
	for (let i = -2; i <= 2; i++) {
		const c = dye(
			[0x695140, 0x8e5439, 0xc08d54, 0x52655d][(v + i + 2) % 4]!,
			"paint",
		);
		for (let j = 0; j <= 1 + ((i + v + 2) % 3); j++)
			k.lathe(
				c,
				[i * 0.414, y + 0.068 * j, 1.432],
				[
					[0.06, 0],
					[0.073, 0.02],
					[0.15, 0.087],
					[0.17, 0.15],
					[0.173, 0.168],
					[0.151, 0.172],
					[0.118, 0.088],
					[0.051, 0.036],
					[0, 0.036],
				],
				16,
			);
	}
}
function rear(k: Kit, kind: Trade, v: number) {
	k.block(dark, 0, 1.32, -1.592, 2.83, 2.146, 0.09);
	for (const i of sides)
		k.block(beam, i * 1.187, 1.329, -1.23, 0.122, 2.223, 0.574);
	for (let j = 0; j < 3; j++) {
		const y = 0.456 + j * 0.641;
		k.block(cedar, 0, y - 0.038, -1.275, 2.564, 0.076, 0.563);
		if (kind === "silk") {
			for (let m = -2; m <= 2; m++)
				for (let t = 0; t < 2; t++)
					k.block(
						fabric(m + t + j + v + 7),
						m * 0.414,
						y + 0.109 + t * 0.21,
						-1.253,
						0.401,
						0.208,
						0.431,
						0.76,
					);
		} else if (kind === "grain") {
			for (let i = -2; i <= 2; i++) bale(k, i * 0.438, y, -1.251, 1.01);
		} else
			for (let t = -2; t <= 2; t++) {
				if ((t + j + v) % 4 === 0) continue;
				const c = (j + t) % 2 ? dye(0x774c35, "paint") : dye(0x534336, "paint");
				k.lathe(
					c,
					[t * 0.414, y, -1.258],
					[
						[0.11, 0],
						[0.174, 0.175],
						[0.161, 0.312],
						[0.087, 0.38],
						[0.083, 0.441],
						[0.1, 0.462],
						[0, 0.462],
					],
					10,
				);
			}
	}
}
export function booth(kind: Trade, v: number, partition: boolean) {
	const k = new Kit();
	if (partition) {
		for (let j = 0; j < 13; j++)
			k.block(
				j % 3 ? wood : cedar,
				-1.5,
				0.304 + j * 0.183,
				-0.136,
				0.105,
				0.18,
				3.283,
				0.72,
			);
		for (const j of [-1, 0, 1])
			k.block(beam, -1.5, 1.408, 1.43 * j, 0.159, 2.39, 0.119);
	}
	if (kind === "shut") {
		if (v === 0) logs(k.local(0.28, 0, 2.478), 4);
		if (v === 1) tools(k.local(-0.5, 0.212, 1.685));
		for (let i = -7; i <= 7; i++)
			k.block(i % 2 ? wood : cedar, i * 0.186, 1.361, 1.601, 0.18, 2.3, 0.078);
		for (const y of [0.441, 1.139, 2.278])
			k.block(beam, 0, y, 1.673, 2.847, 0.114, 0.084);
		k.block(metal, 0, 1.138, 1.732, 0.33, 0.183, 0.051);
		return k.part;
	}
	rear(k, kind, v);
	// The adjoining bay serves the same shop. Leave a break for access behind its counter.
	if (!partition) {
		const store = k.local(v === 1 ? -0.387 : 0.365, 0.212, 0.824);
		store.block(wood, 0, 0.097, 0, 1.83, 0.194, 1.306);
		for (let i = -1; i <= 1; i++) {
			const x = i * 0.563;
			if (kind === "pottery" || kind === "wine") {
				store.prop("jar", [x, 0.194, 0.332], i * 0.81);
				store.prop("jar", [x, 0.194, -0.301], i);
				if (i !== 0) cover(store, x, 0.194, 0.332, fabric(v + 3));
			} else if (kind === "grain") {
				bale(store, x, 0.194, -0.269, 1.286);
				basket(store.local(x, 0.194, 0.312, i * 0.334), 0.246, true);
			} else {
				for (let t = 0; t < 3; t++) {
					const q = store.local(x, 0.194 + 0.18 * t, 0.084, 0.028 * t);
					q.block(fabric(i + t + v + 3), 0, 0.09, 0, 0.522, 0.18, 0.777);
					q.block(rope, 0, 0.09, 0, 0.04, 0.182, 0.781);
				}
			}
		}
		return k.part;
	}
	if (kind === "grain") basket(k.local(0.76, 0, 2.41, 0.248), 0.302, v !== 0);
	if (kind === "silk" && v === 1) basket(k.local(-0.69, 0, 2.414, 0.69), 0.336);
	const display = k.local(0, 0, v === 2 ? -0.382 : v === 1 ? -0.136 : 0);
	const { top, lower, width, under } = counter(
		display,
		kind === "wine" ? 1.077 : 0.796 + v * 0.085,
	);
	if (kind === "wine" || kind === "silk") {
		k.pole(beam, [-1.4, 2.62, 1.57], [1.4, 2.62, 1.57], 0.069);
		for (const i of sides)
			k.block(wood, i * 1.327, 2.628, 1.661, 0.101, 0.119, 0.301);
	}
	if (v !== 2) awning(k, fabric((v * 3 + mark[kind]) % 6), v);
	for (const i of sides) {
		const x = i * 1.121;
		const height = kind === "silk" ? 0.631 : 0.399;
		if (kind === "silk" || kind === "wine")
			k.rod(rope, [x, 2.62, 1.57], [x, 2.13, 1.57], 0.019);
		if (kind === "silk")
			k.block(
				fabric(v + (i + 1) * 2),
				x,
				2.171 - height / 2,
				1.57,
				0.37,
				height,
				0.036,
			);
		else if (kind === "wine") {
			k.prop("ewer", [x, 1.86, 1.556]);
			k.rod(rope, [x, 2.16, 1.57], [x - 0.139, 2.086, 1.556], 0.012);
		}
	}
	if (kind === "wine") {
		// Include both handles and reserve space to lift the jar out of the shelf.
		const pitch = 0.44 + 0.128,
			slots = under - lower >= 0.51 ? Math.floor((width - 0.14) / pitch) : 0;
		const count = Math.min(slots, [2, 3, 1][v]!);
		for (let j = 0; j < count; j++) {
			const x = (j - (count - 1) / 2) * Math.min(0.86, (width - 0.14) / count);
			display.prop("jar", [x, lower, 1.379], x * 0.395);
		}
		for (const i of sides) {
			display.prop("ewer", [i * 0.722, top, 1.419], i * 0.33);
		}
		display.prop("jar", [0, top, 1.36]);
		serve(display, top);
	} else if (kind === "grain") {
		bins(display, top, v);
		for (let i = -2; i <= 2; i++) bale(display, i * 0.368, lower, 1.377, 0.81);
	} else if (kind === "silk") {
		silks(display, top, v);
		bolts(display, v, fabric, lower);
	} else bowls(display, top, v);
	if (kind === "pottery" || kind === "wine") {
		for (const i of sides) {
			if ((v === 1 && i < 0) || (v === 2 && i === 1)) continue;
			k.prop("jar", [i * 1.076, 0, 2.431], v + i * 0.24);
			if (kind === "wine" && i === 1) cover(k, i * 1.076, 0, 2.431, fabric(5));
		}
	}
	const sign = k.local(
		-1.343,
		v === 1 ? -0.109 : v === 2 ? 0.142 : 0,
		2.45,
		Math.PI / 2,
	);
	sign.block(beam, 0.12, 2.292, 0, 1.038, 0.06, 0.064);
	sign.block(brass, -0.372, 2.292, 0, 0.055, 0.076, 0.077);
	sign.block(brass, -0.308, 2.292, 0, 0.024, 0.076, 0.077);
	sign.rod(wood, [0.31, 2.279, 0], [0.621, 2.016, -0.13], 0.047);
	const w = v === 2 ? 0.496 : v === 0 ? 0.432 : 0.375;
	const h = v === 2 ? 0.792 : v === 0 ? 0.542 : 0.38,
		y = 2.105 - h * 0.5;
	for (const i of sides) {
		sign.block(cedar, 0, y + i * (h / 2 + 0.039), 0, w + 0.112, 0.041, 0.102);
		sign.block(wood, i * (w / 2 + 0.04), y, 0, 0.032, h + 0.057, 0.089);
	}
	if (v === 2) {
		for (const x of [-0.208, 0, 0.208]) {
			sign.pole(
				rope,
				[x, y - h / 2 - 0.041, 0],
				[x, y - h / 2 - 0.138, 0],
				0.019,
			);
			sign.pole(
				fabric(mark[kind]),
				[x, y - h / 2 - 0.13, 0],
				[x, y - h / 2 - 0.308, 0],
				0.042,
			);
		}
	}
	for (const i of sides)
		sign.pole(rope, [i * 0.112, 2.305, 0], [i * 0.112, 2.113, 0], 0.017);
	for (const i of sides)
		sign
			.local(0, 0, 0, i === 1 ? 0 : Math.PI)
			.plaque(0, y, 0.012, w, h, mark[kind]);
	return k.part;
}
