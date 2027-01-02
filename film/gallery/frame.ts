import * as T from "three";
import type { Craft } from "../workshop";
import type { Finishes } from "./hall";

/** Stepped picture frame with optional mat and a shadow for the gallery wall. */
export function surround(
	k: Craft,
	f: Finishes,
	parent: T.Object3D,
	w: number,
	h: number,
	slim: boolean,
	mat: boolean,
) {
	const unit = Math.min(h, w) * 0.01;
	let border = 0;
	function band(thickness: number, depth: number, m: T.Material | number) {
		const width = thickness * unit;
		for (const s of [-1, 1]) {
			k.box(
				parent,
				m,
				0,
				s * (h / 2 + border + width / 2),
				depth * 0.5 - 0.046,
				w + 2 * (border + width),
				width,
				0.092 + depth,
			);
			k.box(
				parent,
				m,
				s * (w / 2 + border + width / 2),
				0,
				depth * 0.5 - 0.046,
				width,
				h + 2 * border,
				0.092 + depth,
			);
		}
		border += width;
	}
	if (mat) band(5, -0.001, f.matte);
	band(0.45, 0.009, f.gilding);
	band(0.54, 0.012, 0x3c2614);
	if (!slim) {
		band(1.14, 0.018, f.gilding);
		band(0.36, 0.027, k.brass);
		band(0.73, 0.019, 0x775229);
		band(0.31, 0.021, k.brass);
	}
	band(1.35, 0.03, f.wood);
	band(0.42, 0.039, slim ? 0x302420 : f.gilding);
	k.mesh(
		parent,
		new T.PlaneGeometry((w + 2 * border) * 1.128, (h + 2 * border) * 1.145),
		f.shadow,
		0.012,
		-0.039,
		-0.143,
	);
}
