import {
	board,
	sheet,
	turned,
	within,
	type Of,
	type Frame,
	type P,
	type Built,
	type Rgb,
} from "../house/pieces";
import { band, oblongOf, pierced, reveal, type Opening } from "../landmark/kit";
import {
	bronze,
	iron,
	lamp,
	limestone,
	oak,
	pillar,
	prop,
	stone,
	timber,
	type Batch,
} from "./kit";
import { bottega } from "./shops";
import type { Use } from "./plan";

const trim = { ...limestone, wide: 0.087, out: 0.058 };
const darkWood: Of = { stuff: "planks", tint: [0.21, 0.3, 0.27] };
const mould = (
	out: Built,
	f: Frame,
	h: number,
	w: number,
	y: number,
	d: number,
	what = limestone,
) => board(out, f, [-w / 2, y, -0.015], [w / 2, y + h, d], what, { but: "b" });
function balcony(b: Batch, f: Frame, w: number, y: number, rich: boolean) {
	const out = b.shape;
	mould(out, f, 0.16, w + 0.29, y - 0.15, 0.78, stone);
	mould(out, f, 0.09, w + 0.37, y - 0.077, 0.82);
	const n = Math.floor(w / 0.205);
	for (let i = 0; i <= n; i++) {
		const x = w * (i / n - 0.5);
		if (rich && !(i % 2)) pillar(out, f, x, y, 0.684, 0.81, 0.122);
		else if (!rich)
			board(out, f, [x - 0.014, y, 0.671], [x + 0.014, y + 0.85, 0.699], iron);
	}
	for (const side of [-1, 1]) {
		const x = (side * w) / 2;
		for (const z of [0.2, 0.43])
			board(out, f, [x - 0.018, y, z], [x + 0.018, y + 0.85, z + 0.036], iron);
		board(
			out,
			f,
			[x - 0.041, y + 0.8, 0],
			[x + 0.041, y + 0.88, 0.7],
			rich ? limestone : iron,
		);
		for (let k = 0; k < 3; k++)
			board(
				out,
				f,
				[x - 0.105, y - 0.48 + k * 0.11, 0],
				[x + 0.105, y - 0.36 + k * 0.11, 0.24 + 0.143 * k],
				stone,
			);
	}
	board(
		out,
		f,
		[-w / 2 - 0.075, y + 0.797, 0.61],
		[w / 2 + 0.075, y + 0.884, 0.754],
		rich ? limestone : iron,
	);
	if (!rich)
		board(out, f, [-w / 2, y + 0.185, 0.666], [w / 2, y + 0.21, 0.705], iron);
	for (const x of [-w * 0.36, w * 0.36])
		prop(b, f, "pot", [x, y + 0.014, 0.48], 1.28);
}
/** The opening turns back on itself at the crown. One continuous moulding follows the reveal. */
function ogee(
	x: number,
	y: number,
	wide: number,
	h: number,
	extra: number,
): P[] {
	const half = wide / 2 + extra,
		rise = wide * 0.92 + extra;
	const side = (s: number) =>
		Array.from({ length: 11 }, (_, k): P => {
			const t = k / 10,
				u = 1 - t;
			return [
				x + s * half * (u * u * u + 3 * u * u * t + 0.57 * u * t * t),
				y + h + extra - rise * (u ** 3 + 1.29 * u * u * t + 1.11 * u * t * t),
			];
		});
	return [
		[x - half, y - extra],
		[x + half, y - extra],
		...side(1),
		...side(-1).reverse().slice(1),
	];
}
function gallery(
	b: Batch,
	f: Frame,
	w: number,
	y: number,
	wall: Of,
	open: boolean,
	count: number,
	rng: () => number,
) {
	const out = b.shape;
	const pitch = Math.min(1.45, (w - 3.6) / count);
	const center = open
		? -Math.min(w * 0.117, (w - pitch * count) / 2 - 0.65)
		: 0;
	const mid = within(f, [center, y, 0]);
	const width = pitch * count;
	const a = 0.43,
		h = 2.98;
	const holes: P[][] = [];
	const window = (x: number, l: number, high: number, wide: number) => {
		const arch = (extra: number): P[] => {
			if (!open || (wall.seed ?? 0) % 3) return ogee(x, l, wide, high, extra);
			const radius = wide * 0.5 + extra;
			return [
				[x - radius, l - extra],
				[x + radius, l - extra],
				...Array.from({ length: 17 }, (_, i): P => [
					x + radius * Math.cos((Math.PI * i) / 16),
					l + high - wide * 0.5 + radius * Math.sin((Math.PI * i) / 16),
				]),
			];
		};
		const edge = arch(0);
		holes.push(edge);
		band(out, mid, arch(0.09), edge, 0.085, limestone);
		reveal(out, mid, edge, 0.085, open ? -0.76 : -0.24, stone);
		const back = open ? -0.74 : -0.222;
		sheet(out, mid, edge, [], back, {
			stuff: "glass",
			seed: Math.floor(rng() * 255),
			tint: [1, 1, 1],
		});
		for (const row of [0.25, 0.48, 0.65])
			board(
				out,
				mid,
				[x - wide / 2, l + row * high, back],
				[x + wide / 2, l + row * high + 0.035, back + 0.04],
				timber,
			);
		board(
			out,
			mid,
			[x - 0.025, l, back],
			[x + 0.025, l + high - 0.06, back + 0.04],
			timber,
		);
	};
	for (let j = 0; j < count; j++)
		window(pitch * (j - (count - 1) / 2), a, h, pitch - 0.222);
	for (const side of [-1, 1]) {
		const free = w / 2 - side * center - width / 2;
		const num = Math.max(0, Math.floor(free / 1.72));
		for (let i = 0; i < num; i++) {
			const x = side * (width / 2 + (free * (i + 0.5)) / num);
			window(x, 0.85, 2.45, 0.9);
			board(
				out,
				mid,
				[x - 0.58, 0.73, -0.03],
				[x + 0.58, 0.86, 0.2],
				limestone,
			);
		}
	}
	sheet(
		out,
		mid,
		oblongOf(-w / 2 - center, w / 2 - center, 0, 3.95),
		holes,
		0,
		wall,
	);
	for (let i = 0; i <= count; i++) {
		const x = (i - count / 2) * pitch;
		pillar(out, mid, x, 0.33, 0.065, 2.18, 0.157);
		prop(b, mid, "capital", [x, 2.16, 0.08], 0.91);
		if (i > 0 && i < count) {
			for (let j = 0; j < 4; j++) {
				const t = Math.PI * j * 0.5;
				const u = x + 0.097 * Math.cos(t),
					v = 3.22 + 0.097 * Math.sin(t);
				const circle = Array.from({ length: 12 }, (_, k): P => [
					u + 0.092 * Math.cos(k * 0.524),
					v + 0.092 * Math.sin(k * 0.524),
				]);
				sheet(out, mid, circle, [], 0.012, {
					stuff: "dark",
					tint: [0.19, 0.145, 0.118],
				});
				band(
					out,
					mid,
					circle.map(([a, b]) => [u + (a - u) * 1.3, v + (b - v) * 1.3]),
					circle,
					0.045,
					limestone,
				);
			}
		}
	}
	balcony(b, mid, width + 0.15, 0.35, open);
	mould(out, f, 0.12, w, y + 3.76, 0.104);
}
function door(
	b: Batch,
	f: Frame,
	wide: number,
	wet: boolean,
	rich: boolean,
	near: boolean,
	wall: Of,
	rng: () => number,
) {
	const out = b.shape,
		work = { out, chance: rng, detail: near ? 1 : 0 };
	const h = wide / 2;
	const gate = Math.min(wide * 0.45, rich ? 2.77 : wet ? 1.98 : 1.31);
	const rise = rich ? 3.4 : wet ? 2.99 : 2.55;
	const entrances = rich && wet && wide > 15 ? 3 : 1;
	const holes: Opening[] = [];
	for (let k = 0; k < entrances; k++) {
		const x = (k - (entrances - 1) / 2) * (gate + 0.48);
		const deep = wet && rich ? 0.825 : 0.25;
		holes.push({
			x,
			y: 0,
			wide: gate,
			high: rise,
			head: wet || rich ? "round" : "bent",
			fill: "door",
			deep,
			leaf: wet ? darkWood : oak,
			round: { ...trim, wide: 0.156, out: 0.117 },
		});
		if (!near) continue;
		for (const s of [-1, 1]) {
			const c = x + s * gate * 0.25;
			for (const y of [0.22, 1.04]) {
				board(
					out,
					f,
					[c - gate * 0.187, y, -deep],
					[c + gate * 0.187, y + 0.59, -deep + 0.041],
					wet ? darkWood : timber,
					{ laid: true },
				);
				board(
					out,
					f,
					[c - gate * 0.151, y + 0.048, -deep + 0.042],
					[c + gate * 0.151, y + 0.542, -deep + 0.062],
					wet ? timber : oak,
					{ laid: true },
				);
			}
			for (const y of [0.29, 1.25, 1.87])
				board(
					out,
					f,
					[x + s * gate * 0.418 - 0.026, y, -deep + 0.05],
					[x + s * gate * 0.418 + 0.026, y + 0.056, -deep + 0.095],
					bronze,
				);
			if (wet) prop(b, f, "ring", [x + s * (gate / 2 + 0.21), 0.31, 0.061]);
			prop(b, f, "ring", [x + s * 0.152, 1, -deep + 0.064], 0.7);
		}
		board(
			out,
			f,
			[x - gate / 2 - 0.07, 0.002, -deep],
			[x + gate / 2 + 0.07, 0.084, 0.21],
			stone,
		);
		if (wet)
			for (let i = 0; i < 6; i++) {
				const z = 0.18 + i * 0.143;
				board(
					out,
					f,
					[x - gate / 2 - 0.083, -1.43, z],
					[x + gate / 2 + 0.083, -0.09 - i * 0.17, z + 0.151],
					stone,
				);
			}
	}
	const free = h - (entrances * (gate + 0.48) - 0.48) / 2;
	const n = Math.floor(free / 1.85);
	for (const s of [-1, 1])
		for (let j = 0; j < n; j++) {
			const x = s * (h - ((j + 0.5) * free) / n);
			holes.push({
				x,
				y: wet ? 1.5 : 0.96,
				wide: 0.876,
				high: wet ? 1.06 : 1.52,
				deep: 0.22,
				fill: "dark",
				head: rich ? "bent" : "flat",
				bars: 0.14,
				leaf: iron,
				round: trim,
			});
		}
	pierced(work, f, oblongOf(-h, h, 0, 3.8), holes, wall);
	if (near && wide > 4) {
		lamp(b, f, gate * 0.5 + (entrances === 3 ? 0.24 : 0.39), 3.04);
		if (!wet)
			board(
				out,
				f,
				[-gate * 0.5 - 0.71, 1.76, 0],
				[-gate * 0.5 - 0.23, 1.98, 0.018],
				limestone,
			);
	}
}
export type Face = {
	wide: number;
	floors: number;
	use: Use;
	wet: boolean;
	near: boolean;
	wall: Of;
	shutter: Rgb;
	rng: () => number;
};
export function front(
	b: Batch,
	f: Frame,
	{ wide: w, floors, use, wet, near, wall, shutter, rng }: Face,
) {
	const out = b.shape,
		h = w / 2,
		rich = use === "palace" || use === "arcade";
	if (use === "passage") {
		const arch: Opening = {
			x: 0,
			y: 0,
			wide: w - 0.18,
			high: 3.51,
			head: "bent",
			deep: 0.15,
			fill: "none",
			round: trim,
		};
		pierced(
			{ out, chance: rng, detail: 2 },
			f,
			oblongOf(-h, h, 0, 3.8),
			[arch],
			wall,
		);
	} else if (use === "fruit" || use === "glass")
		bottega(b, f, wall, use === "glass", rng);
	else door(b, f, w, wet, rich, near, wall, rng);
	const columns = Math.max(2, Math.floor(w / 2.18));
	const pitch = w / columns;
	const blind: Of = { stuff: "slats", tint: shutter };
	let y = 3.8;
	mould(out, f, 0.125, w, 3.67, 0.084);
	for (let j = 1; j < floors; j++) {
		if (rich && (j === 1 || (use === "arcade" && j === 2))) {
			gallery(
				b,
				f,
				w,
				y,
				wall,
				use === "arcade",
				use === "arcade" ? 6 : 4,
				rng,
			);
			y += 3.95;
			continue;
		}
		const last = j === floors - 1,
			height = last ? 1.49 : 1.95;
		const holes: Opening[] = [];
		for (let k = 0; k < columns; k++) {
			const x = (k + 0.5) * pitch - h;
			const span = Math.min(1, pitch * 0.418),
				l = 0.72 + (last ? 0.19 : 0);
			const closed = rng() < 0.145;
			holes.push({
				x,
				y: y + l,
				wide: span,
				high: height,
				deep: 0.163,
				head: rich ? "round" : "flat",
				fill: closed ? "louvres" : "glass",
				leaf: blind,
				round: trim,
				rails: 2,
			});
			if (!closed)
				board(
					out,
					f,
					[x - 0.022, y + l, -0.16],
					[x + 0.022, y + l + height, -0.1],
					darkWood,
				);
			const sill = y + l;
			board(
				out,
				f,
				[x - span * 0.5 - 0.166, sill - 0.098, -0.03],
				[x + span * 0.5 + 0.166, sill + 0.003, 0.235],
				limestone,
				{ but: "b" },
			);
			if (!rich && !closed)
				for (const s of [-1, 1]) {
					const hold = within(
						f,
						[x + s * (span * 0.5 + 0.087), sill, 0.108],
						-s * rng() * 0.26,
					);
					const [a, c] = s > 0 ? [0, span * 0.46] : [-span * 0.46, 0];
					board(out, hold, [a, 0, 0], [c, height, 0.053], blind, {
						laid: true,
						but: "b",
					});
					for (const yy of [0.12, height - 0.14])
						board(out, hold, [a, yy, 0.053], [c, yy + 0.041, 0.075], darkWood);
				}
			if (near && rng() < 0.28)
				prop(b, f, "pot", [x, sill + 0.004, 0.105], 0.96);
		}
		pierced(
			{ out, chance: rng, detail: near ? 1 : 0 },
			f,
			oblongOf(-h, h, y, y + 3.16),
			holes,
			wall,
		);
		if (near && !rich && j === 1 && w > 5.6 && rng() < 0.45)
			balcony(b, f, pitch * (columns % 2 ? 1 : 1.71), y + 0.49, false);
		y += 3.16;
	}
	mould(out, f, 0.175, w, y - 0.22, 0.172);
	if (near) {
		for (let x = -h + 0.225; x < h - 0.13; x += 0.435)
			board(
				out,
				f,
				[x - 0.068, y - 0.39, 0.007],
				[x + 0.068, y - 0.207, 0.144],
				stone,
			);
		const drain = within(f, [h - 0.13, 0, 0.118]);
		turned(
			out,
			drain,
			[0, 0.17, 0],
			[
				[0.067, 0],
				[0.054, 0.4],
				[0.054, y - 0.6],
				[0.098, y - 0.21],
			],
			iron,
			7,
		);
	}
	return y;
}
