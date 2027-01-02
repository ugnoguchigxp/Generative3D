import {
	bar,
	board,
	built,
	frame,
	point,
	quad,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../../house/pieces";
import { rounded, swept } from "../../house/swept";
import type { V } from "../../vector";
import { sides } from "./index";

export type Fitting = {
	name: "tile" | "jar" | "ewer" | "drum";
	at: V;
	turn: number;
};
export const dye = (
	rgb: number,
	stuff: Of["stuff"] = "timber",
	seed = 0,
): Of => ({
	stuff,
	seed,
	tint: [(rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255],
});
export const wood = dye(0x865133),
	beam = dye(0x593524),
	cedar = dye(0x996341),
	red = dye(0x963c26),
	rust = dye(0x6e2d22),
	stone = dye(0x978779, "ashlar"),
	tile = dye(0x4b5052, "clay"),
	plaster = dye(0xd6b587, "plaster"),
	dark = dye(0x362821),
	metal = dye(0x494137, "iron"),
	brass = dye(0xb58a4e, "iron"),
	rope = dye(0xc89961),
	black = dye(0x171310, "dark");

export function section() {
	const shape = built();
	const props: Fitting[] = [];
	return { shape, props };
}
export type Section = ReturnType<typeof section>;
/** In a frontage frame +z always faces the street. */
export class Kit {
	constructor(
		readonly part = section(),
		readonly f: Frame = frame([0, 0, 0]),
	) {}
	local(x: number, y: number, z: number, turn = 0) {
		return new Kit(this.part, within(this.f, [x, y, z], turn));
	}
	prop(name: Fitting["name"], at: V, turn = 0) {
		this.part.props.push({
			name,
			at: point(this.f, at),
			turn: Math.atan2(this.f.z[0], this.f.z[2]) + turn,
		});
	}
	block(
		c: Of,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		open = 1,
	) {
		board(
			this.part.shape,
			this.f,
			[x - w / 2, y - h / 2, z - d / 2],
			[x + w / 2, y + h / 2, z + d / 2],
			c,
			{ open },
		);
	}
	rod(c: Of, a: V, b: V, w: number, d = w) {
		bar(
			this.part.shape,
			this.f,
			a,
			b,
			w,
			d,
			c,
			a[0] === b[0] && a[2] === b[2] ? [0, 0, 1] : [0, 1, 0],
		);
	}
	pole(c: Of, a: V, b: V, diameter: number, n = 8) {
		const up: V = a[0] === b[0] && a[2] === b[2] ? [0, 0, 1] : [0, 1, 0];
		swept(this.part.shape, this.f, [a, b], rounded(diameter, n), c, {
			up,
			smooth: true,
			ends: true,
		});
	}
	lathe(c: Of, p: V, rows: P[], n = 12) {
		const first = this.part.shape.grain.length;
		turned(this.part.shape, this.f, p, rows, c, n);
		if (c.stuff === "timber" && rows.length === 2 && rows[1]![1] > 1) {
			const g = this.part.shape.grain;
			for (let i = first; i < g.length; i += 2)
				[g[i], g[i + 1]] = [g[i + 1]!, g[i]!];
		}
	}
	face(c: Of, a: V, b: V, d: V, e: V, from: P = [0, 0]) {
		quad(this.part.shape, this.f, [a, b, d, e], c, { from });
	}
	// Sign index selects one inscription, with unit coordinates centred on the plaque.
	plaque(x: number, y: number, z: number, w: number, h: number, mark: number) {
		this.block(beam, x, y, z, w + 0.065, h + 0.065, 0.06);
		const ink = dye(0xe8c286, "sign", mark);
		const uv = this.part.shape.grain,
			first = uv.length;
		this.face(
			ink,
			[x - w / 2, y - h / 2, z + 0.031],
			[x + w / 2, y - h / 2, z + 0.031],
			[x + w / 2, y + h / 2, z + 0.031],
			[x - w / 2, y + h / 2, z + 0.031],
			[-w / 2, -h / 2],
		);
		for (let i = first; i < uv.length; i += 2) {
			uv[i] = uv[i]! / w;
			uv[i + 1] = uv[i + 1]! / h;
		}
	}
}
/** Column from the plinth through the corbels to the underside of the purlin. */
export function column(
	k: Kit,
	x: number,
	z: number,
	y: number,
	top: number,
	diam: number,
	c = red,
) {
	const d = diam,
		cap = top - 1.68 * d;
	k.block(stone, x, y + 0.31 * d, z, 1.6 * d, 0.62 * d, 1.6 * d);
	k.lathe(
		c,
		[x, y + 0.62 * d, z],
		[
			[0.52 * d, 0],
			[0.48 * d, cap - y - 0.62 * d],
		],
		14,
	);
	k.block(beam, x, cap + 0.23 * d, z, 1.35 * d, 0.46 * d, 1.35 * d);
	k.block(c, x, cap + 0.65 * d, z, 3.42 * d, 0.44 * d, 1.14 * d);
	k.block(c, x, cap + 1.03 * d, z, 1.14 * d, 0.36 * d, 3.48 * d);
	for (const i of sides) {
		k.block(
			c,
			x + i * 1.39 * d,
			cap + 1.07 * d,
			z,
			0.65 * d,
			0.48 * d,
			1.03 * d,
		);
		k.block(beam, x, cap + 1.442 * d, z + i * 1.4 * d, d, 0.476 * d, 0.66 * d);
	}
	k.block(beam, x, cap + 1.48 * d, z, d * 4.22, d * 0.4, d);
	k.block(dark, x, y + 0.72 * d, z, d * 1.03, d * 0.2, d * 1.03);
}
export function ring(k: Kit, x: number, y: number, z: number, r: number) {
	for (let i = 0; i < 16; i++) {
		const at = (t: number): V => [
			x + r * Math.sin((t * Math.PI) / 8),
			y + r * Math.cos((t * Math.PI) / 8),
			z,
		];
		k.pole(brass, at(i), at(i + 1), r * 0.184, 6);
	}
}
