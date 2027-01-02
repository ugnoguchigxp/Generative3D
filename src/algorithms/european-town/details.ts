import {
	bar,
	board,
	quad,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
export const stone: Of = { stuff: "ashlar", tint: [0.75, 0.68, 0.56] },
	chalk: Of = { stuff: "plaster", tint: [0.88, 0.83, 0.72] };
export const oak: Of = { stuff: "timber", tint: [0.32, 0.218, 0.155] },
	iron: Of = { stuff: "iron", tint: [0.18, 0.2, 0.21] };
type Fitting = {
	name: "ringKnocker" | "urn" | "potted" | "cask" | "produce";
	at: V;
	turn: number;
};
export type Planting = {
	at: V;
	sort: "oak" | "ash" | "olive" | "cypress";
	tall: number;
	seed: number;
	turn: number;
	shade: number;
};
export type Drawing = {
	shape: Built;
	fittings: Fitting[];
	lamps: V[];
	trees: Planting[];
	roadEnd: number;
	trim: Built;
	trimStart: number;
};
export function tools(out: Built, f: Frame) {
	const box = (
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		of: Of,
		but = "",
	) =>
		board(out, f, [x - w / 2, y, z - d], [x + w / 2, y + h, z], of, {
			laid: true,
			but,
		});
	function rail(x: number, y: number, z: number, w: number, high = 0.9) {
		box(x, y + high - 0.07, z, w, 0.07, 0.07, iron);
		const count = Math.max(2, Math.ceil(w / 0.19));
		for (let i = 0; i <= count; i++)
			box(x + w * (i / count - 0.5), y, z, 0.034, high, 0.034, iron);
	}
	/** The underside is part of the opening, including when seen from behind. */
	function arch(
		x: number,
		spring: number,
		z: number,
		span: number,
		rise: number,
		depth: number,
		of: Of,
	) {
		const steps = 12;
		const arc = (i: number, a: number): V => [
			x - (span / 2) * Math.cos((Math.PI * i) / steps),
			spring + rise * Math.sin((Math.PI * i) / steps),
			z - a,
		];
		for (let j = 0; j < steps; j++) {
			for (const t of [0, depth]) {
				const a = arc(j, t),
					b = arc(j + 1, t);
				quad(
					out,
					f,
					[
						a,
						b,
						[b[0], spring + rise + 0.12, z - t],
						[a[0], spring + rise + 0.12, z - t],
					],
					of,
				);
			}
			quad(
				out,
				f,
				[arc(j, 0), arc(j + 1, 0), arc(j + 1, depth), arc(j, depth)],
				of,
				{ open: [0.55, 0.55, 0.55, 0.55] },
			);
			bar(
				out,
				f,
				arc(j, -0.055),
				arc(j + 1, -0.055),
				0.16,
				0.16,
				j === 5 || j === 6 ? chalk : stone,
				[0, 0, 1],
			);
		}
	}
	return { box, rail, arch };
}
