import type { Mesh } from "../mesh";
import { hash2 } from "../value-noise";
import type { V } from "../vector";
import { type Edge, edgeOf } from "./cliff";
import { faceAt, outAt } from "./faces";
import type { WaterfallForm } from "./kinds";
import { type Column, soaked } from "./sheet";

/** A place on the cliff itself where something can take hold: on one of its steps, or where it is not too steep. */
export type Rest = {
	x: number;
	y: number;
	z: number;
	/** Metres down for each metre out. */
	steep: number;
};
/** Steeper than this nothing stays, metres down for each metre out; and so far from water it is dry enough. */
const [STEEPEST, DRY] = [2.4, 1.7] as const;

/** On what is steeper than this the place is moved to the rock from before it, and else it lies on that as it is. */
const STEEP = 0.6;
/** Springs whose seam lies less than so many parts of the height under the edge are hung with what grows on that. */
const HANGS = 0.4;

/** Moves a place into the cliff, or out of it, to where its face is just there: that stands out by its blocks and lies back by whole parts of it. */
function settled({ position: p }: Mesh, { nx, nz }: Edge, at: Rest): Rest {
	if (at.steep <= STEEP) return at;
	let [nearest, by] = [Infinity, 0];
	for (let i = 0; i < p.length; i += 3) {
		const up = p[i + 1]! - at.y;
		if (up * up >= nearest) continue;
		const [dx, dz] = [p[i]! - at.x, p[i + 2]! - at.z];
		const out = dx * nx + dz * nz;
		const aside = dx * nz - dz * nx;
		// (How far before it or behind it that lies counts for little: that is what is asked.)
		const off = aside * aside + up * up + 0.03 * out * out;
		if (off < nearest) [nearest, by] = [off, out];
	}
	return { ...at, x: at.x + nx * by, z: at.z + nz * by };
}

/** Where the cliff has room for trees and bushes between and beside its waters, about `apart` metres from each other. */
export function restsOf(
	form: WaterfallForm,
	columns: readonly Column[],
	cliff: Mesh,
	apart: number,
): Rest[] {
	const hangs = form.springs && form.springs.below < HANGS * form.high;
	if (!form.ledges.length && !hangs) return [];
	const wet = new Map<string, V[]>();
	const cell = (v: number) => Math.floor(v / DRY);
	const much = soaked(
		columns,
		columns.map(({ way }) => way),
	);
	for (const [i, { way, to }] of columns.entries()) {
		for (const [j, { out, y }] of way.entries()) {
			if (!much[i * way.length + j]) continue;
			const { x, z, nx, nz } = to(form.high - y);
			const at: V = [x + nx * out, y, z + nz * out];
			const key = `${cell(at[0])},${cell(at[2])}`;
			wet.set(key, [...(wet.get(key) ?? []), at]);
		}
	}
	const dry = (x: number, y: number, z: number) => {
		for (const dx of [-1, 0, 1])
			for (const dz of [-1, 0, 1])
				for (const p of wet.get(`${cell(x) + dx},${cell(z) + dz}`) ?? [])
					if (
						Math.hypot(p[0] - x, p[2] - z) < DRY &&
						// (The rows of the water lie some metres apart.)
						Math.abs(p[1] - y) < 4
					)
						return false;
		return true;
	};
	const rests: Rest[] = [];
	for (const [i, it] of edgeOf(form, apart, 0).entries()) {
		const face = faceAt(form, it, Math.abs(it.off));
		// (Over springs that come out near its edge all is green down to them.)
		if (hangs) {
			const { below } = form.springs!;
			for (
				let down = apart * 0.5 * hash2(i, 5, 57);
				down < below * 0.72;
				down += apart * 0.6
			) {
				const y = form.high - down;
				const out = outAt(face, y);
				const [x, z] = [it.x + it.nx * out, it.z + it.nz * out];
				if (dry(x, y, z))
					rests.push(settled(cliff, it, { x, y, z, steep: Infinity }));
			}
			continue;
		}
		// (From one of its corners to the next it may be less than there is room for: so it is gone along in even steps.)
		let left = apart * hash2(i, 3, 57);
		for (let k = 0; k + 1 < face.length; k++) {
			const [a, b] = [face[k]!, face[k + 1]!];
			const wide = b[0] - a[0];
			const steep = (a[1] - b[1]) / (wide || 1e-6);
			if (steep < 0 || steep > STEEPEST) continue;
			const long = Math.hypot(wide, b[1] - a[1]);
			for (; left <= long; left += apart) {
				const [out, y] = [0, 1].map(
					(n) => a[n]! + ((b[n]! - a[n]!) * left) / long,
				) as [number, number];
				const [x, z] = [it.x + it.nx * out, it.z + it.nz * out];
				if (y > 1 && dry(x, y, z))
					rests.push(settled(cliff, it, { x, y, z, steep }));
			}
			left -= long;
		}
	}
	return rests;
}
