/** A hollow enemy tower. Local X follows the walk, Z faces the valley. */
import { point, type Of } from "../../house/pieces";
import { hash } from "../../random";
import { arch } from "../capitals/fort";
import { roofline } from "../capitals/timber";
import { beam, dye, stone, type Kit } from "../han-market/kit";
import { enemyTower, type Plan, type Tower } from "./types";

export const masonry = dye(0x85847f, "brick");
export const granite = dye(0x81796d, "ashlar");
const coping = dye(0xaba69b, "ashlar"),
	dark = dye(0x56504a, "brick");
const ceiling = 3.65,
	thick = enemyTower.wall;

/** Both faces have three real openings looking out from the through chamber. */
function gallery(f: Kit, width: number, detail: number) {
	const step = width / 3,
		r = 0.43,
		sill = 1.08;
	for (const x of [-step, 0, step]) {
		const bay = f.local(x, 0, 0);
		const pier = (step - 2 * r) / 2;
		for (const i of [-1, 1])
			bay.block(
				masonry,
				i * (r + pier / 2),
				ceiling / 2,
				0,
				pier,
				ceiling,
				thick,
			);
		bay.block(masonry, 0, sill / 2, 0, 2 * r, sill, thick);
		if (detail > 0) {
			arch(bay, r, 2.15, r, ceiling, thick, masonry);
			bay.block(coping, 0, sill - 0.075, 0, 2 * r + 0.28, 0.15, thick + 0.22);
		} else
			bay.block(
				masonry,
				0,
				(ceiling + 2.55) / 2,
				0,
				2 * r,
				ceiling - 2.55,
				thick,
			);
	}
}

/** The chamber widens towards the foot. Read the terrain under its corners,
 * which project beyond the toes of the adjoining wall. */
function foundation(f: Kit, p: Plan, t: Tower) {
	const a = t.radius,
		b = t.halfDepth;
	let bottom = -p.height;
	for (const x of [-a, 0, a])
		for (const z of [-b - 0.45, 0, b + 0.45]) {
			const [u, , v] = point(f.f, [x, 0, z]);
			bottom = Math.min(bottom, p.ground(u, v) - t.level - 0.5);
		}
	const course = (
		low: number,
		high: number,
		from: number,
		to: number,
		of: Of,
	) => {
		for (const i of [-1, 1]) {
			f.face(
				of,
				[-a, low, i * from],
				[a, low, i * from],
				[a, high, i * to],
				[-a, high, i * to],
			);
			f.face(
				of,
				[i * a, low, -from],
				[i * a, low, from],
				[i * a, high, to],
				[i * a, high, -to],
			);
		}
	};
	course(bottom, bottom * 0.7, b + 0.45, b + 0.3, granite);
	course(bottom * 0.7, -0.24, b + 0.3, b, masonry);
	// Extend the existing walk out to the window sills without laying
	// two coplanar floors across the middle.
	const lip = b + 0.09;
	for (const i of [-1, 1])
		f.block(
			coping,
			0,
			-0.13,
			(i * (lip + p.crest)) / 2,
			2 * a,
			0.26,
			lip - p.crest,
		);
}

function battlements(f: Kit, span: number, detail: number) {
	const count = 5;
	const step = span / count;
	f.block(masonry, 0, 0.35, 0, span, 0.7, 0.48);
	for (let i = 0; i < count; i++) {
		const x = (i - 2) * step;
		f.block(masonry, x, 1, 0, step * 0.69, 0.65, 0.48);
		if (detail > 0) f.block(coping, x, 1.37, 0, step * 0.72, 0.1, 0.55);
	}
}

export function watchtower(f: Kit, p: Plan, t: Tower, detail: number) {
	const a = t.radius,
		b = t.halfDepth;
	foundation(f, p, t);
	const roof = ceiling + 0.32;
	for (const i of [-1, 1]) {
		gallery(
			f.local(0, 0, i * (b - thick / 2), i < 0 ? Math.PI : 0),
			2 * (a - thick),
			detail,
		);
		const end = f.local(i * (a - thick / 2), 0, 0, (i * Math.PI) / 2);
		const r = enemyTower.door;
		for (const side of [-1, 1]) {
			end.block(
				masonry,
				(side * (r + b)) / 2,
				ceiling / 2,
				0,
				b - r,
				ceiling,
				thick,
			);
			if (detail > 0) {
				end.block(stone, side * (r + 0.18), 1.04, 0, 0.36, 2.08, thick + 0.11);
				end.block(dark, side * (r + 0.15), 0.14, 0, 0.36, 0.28, thick + 0.17);
			}
		}
		arch(end, r, 2.08, 0.97, ceiling, thick, masonry);
		battlements(f.local(0, roof, i * (b - 0.18)), 2 * a, detail);
		battlements(
			f.local(i * (a - 0.18), roof, 0, Math.PI / 2),
			2 * b - 0.84,
			detail,
		);
		if (detail > 0)
			for (const x of [-2.55, 0, 2.55])
				f.block(
					beam,
					x,
					ceiling - 0.1,
					i * (b - thick - 0.08),
					0.19,
					0.28,
					0.28,
				);
	}
	f.block(granite, 0, ceiling + 0.1, 0, 2 * a + 0.18, 0.22, 2 * b + 0.18);
	f.block(coping, 0, roof - 0.06, 0, 2 * a + 0.36, 0.12, 2 * b + 0.36);
	// Select by the tower's world position, so that extending the wall
	// cannot change an earlier roof or its tile attachment points.
	if (
		hash(p.seed, Math.round(t.at[0] * 10), Math.round(t.at[1] * 10)) % 3 ===
		0
	) {
		const hut = f.local(0, roof, 0);
		hut.block(masonry, 0, 1.18, 0, 4.06, 2.36, 2.86);
		for (const side of [-1, 1])
			for (const x of [-1, 0, 1]) {
				hut.block(beam, x, 1.43, side * 1.43, 0.58, 0.78, 0.06);
				if (detail > 0)
					hut.block(coping, x, 1.01, side * 1.45, 0.78, 0.09, 0.15);
			}
		roofline(hut, 5.04, 3.89, 2.38, 1.11, false, detail === 2);
	}
}
