/** Structures above (and underneath) the walk. Posts leave the centre open. */
import { builder, lime as white, roof as tiled, tiles } from "../../edo/build";
import { gabled } from "../../landmark/kit";
import { arch } from "../capitals/fort";
import { brick, earth, lime, roofline } from "../capitals/timber";
import {
	beam,
	column,
	dye,
	red,
	stone,
	tile,
	wood,
	type Kit,
} from "../han-market/kit";
import { masonry, watchtower } from "./watchtower";
import { roadLevel } from "./fixtures";
import { roof } from "../han-market/roof";
import type { Access, Gate, Plan, Style, Tower } from "./types";

const slate = dye(0x555562, "ashlar"),
	ashlar = dye(0x978e7e, "ashlar");
export const finishes = {
	han: dye(0xb08a62, "plaster", 44),
	tang: earth,
	song: dye(0xa88a67, "plaster", 44),
	yuan: earth,
	ming: brick,
	"great-wall": masonry,
	stone: ashlar,
	timber: wood,
	japanese: dye(0x756f66, "ashlar"),
};
function shelter(
	k: Kit,
	style: Style,
	half: number,
	d: number,
	detail: number,
	upper: boolean,
	corner = false,
) {
	const western = style === "stone" || style === "timber",
		japan = style === "japanese";
	const h = 3.1;
	const post =
		style === "stone"
			? stone
			: western || japan || style === "han"
				? beam
				: red;
	for (const s of [-1, 1]) {
		const x = corner ? 0.32 : half - 0.36;
		for (const i of [-1, 1]) {
			if (western || japan || detail === 0)
				k.block(post, s * x, h / 2, i * d, 0.32, h, 0.32);
			else column(k, s * x, i * d, 0, h, 0.24, post);
		}
		k.block(post, 0, h - 0.16, s * d, 2 * half, 0.35, 0.32);
		k.block(beam, s * x, h - 0.15, 0, 0.31, 0.32, 2 * d + 0.35);
	}
	const w = 2 * half,
		depth = 2 * d + 0.58;
	k.block(beam, 0, h, 0, w, 0.18, depth);
	if (western) {
		if (style === "timber")
			gabled(k.part.shape, k.f, {
				wide: w,
				from: -depth / 2,
				to: depth / 2,
				low: h + 0.07,
				pitch: 0.83,
				over: 0.48,
				cover: slate,
				under: beam,
				wall: wood,
			});
		else
			for (const side of [-1, 1]) {
				for (const [f, width] of [
					[k.local(0, h, (side * depth) / 2), w],
					[k.local((side * w) / 2, h, 0, Math.PI / 2), depth],
				] as const) {
					f.block(stone, 0, 0.34, 0, width, 0.65, 0.38);
					const n = Math.round(width / 1.25);
					for (let i = 0; i < n; i++)
						f.block(
							ashlar,
							((i + 0.5) / n - 0.5) * width,
							0.94,
							0,
							0.72,
							0.6,
							0.4,
						);
				}
			}
		return;
	}
	if (japan) {
		const f = k.local(0, h, depth / 2);
		f.block(white, 0, 0.76, -depth / 2, w, 1.5, depth);
		for (const s of [-1, 1])
			for (const x of [-1, 0, 1])
				k.block(
					beam,
					x * half * 0.55,
					h + 0.91,
					s * (depth / 2 + 0.02),
					0.38,
					0.48,
					0.1,
				);
		tiled(
			builder(k.part.shape, f.f),
			w,
			depth,
			1.5,
			0.62,
			0.7,
			tiles,
			white,
			detail > 0,
		);
		return;
	}
	const canopy = (width: number, deep: number, y: number, rise: number) => {
		if (style === "han")
			roof(k, width, deep, y, rise, width * 0.44, 0, detail > 1, detail === 0);
		else roofline(k, width, deep, y, rise, style === "tang", detail > 1);
	};
	if (upper && style !== "yuan") {
		k.block(lime, 0, h + 1, 0, w * 0.77, 2, depth * 0.79);
		for (const s of [-1, 1]) {
			k.block(beam, 0, h + 1.48, s * depth * 0.4, w * 0.66, 0.71, 0.1);
			for (let i = -2; i <= 2; i++)
				k.block(red, w * i * 0.16, h + 1, s * depth * 0.425, 0.17, 2, 0.19);
		}
		canopy(w + 0.6, depth + 0.4, h + 2, 1.7);
	}
	const over = style === "tang" ? 2.2 : 1.35;
	canopy(
		w + over,
		depth + over,
		h + 0.09,
		upper && style !== "yuan" ? 1.05 : 1.7,
	);
}

export function tower(k: Kit, p: Plan, t: Tower, detail: number) {
	const f = k.local(t.at[0], t.level, t.at[1], t.turn);
	if (p.options.style === "great-wall" && !t.corner)
		return watchtower(f, p, t, detail);
	shelter(
		f,
		p.options.style,
		t.radius - 0.8,
		t.halfDepth,
		detail,
		p.options.style === "ming",
		t.corner,
	);
}
export function portal(k: Kit, p: Plan, g: Gate, detail: number) {
	const f = k.local(g.at[0], g.sill, g.at[1], g.turn);
	const r = g.width / 2,
		style = p.options.style;
	const w = p.sections[g.section]!;
	const sense = w.on[0] * w.out[1] - w.on[1] * w.out[0];
	const y = (x: number, z: number) =>
		g.kind === "road" ? roadLevel(g, sense * x, z) - g.sill : 0;
	const vaulted =
		style === "yuan" ||
		style === "great-wall" ||
		style === "ming" ||
		style === "stone" ||
		g.kind === "water";
	if (vaulted) {
		const rise = Math.min(r * 0.65, g.clear - 2.15);
		arch(
			f,
			r,
			g.clear - rise,
			rise,
			g.clear + 0.08,
			2 * p.crest,
			finishes[style],
		);
	}
	for (const s of [-1, 1])
		for (const i of [-1, 1]) {
			const base = y(i * r, s * p.crest);
			const pier = f.local(i * (r + 0.23), base, s * p.crest);
			pier.block(
				vaulted ? stone : beam,
				0,
				(g.clear - base) / 2,
				0,
				0.47,
				g.clear - base,
				0.47,
			);
			pier.block(stone, 0, 0.27, 0, 0.64, 0.54, 0.66);
		}
	if (!vaulted)
		for (const i of [-1, 1])
			f.block(beam, 0, g.clear + 0.15, i * p.crest, g.width + 1.4, 0.31, 0.56);
	if (g.kind === "road") {
		const d = p.foot;
		f.face(
			stone,
			[-r, y(-r, d), d],
			[r, y(r, d), d],
			[r, y(r, -d), -d],
			[-r, y(-r, -d), -d],
		);
		shelter(
			f.local(0, g.level - g.sill, 0),
			style,
			r + 0.6,
			p.crest - 0.33,
			detail,
			true,
		);
	}
}

export function stair(k: Kit, a: Access) {
	const f = k.local(a.at[0], 0, a.at[1], a.turn);
	for (const [j, s] of a.flights.entries()) {
		const depth = s.to - s.from,
			mid = -(s.to + s.from) / 2;
		f.block(
			stone,
			0,
			(s.base + s.level) / 2,
			mid,
			a.width,
			s.level - s.base,
			depth,
		);
		f.block(tile, 0, s.level - 0.044, mid, a.width + 0.016, 0.083, depth);
		if (j % 3 === 0 || j === a.flights.length - 1)
			for (const i of [-1, 1])
				f.block(
					beam,
					i * (a.width / 2 - 0.05),
					s.level + 0.46,
					mid,
					0.11,
					0.92,
					0.11,
				);
		const next = a.flights[j + 1];
		for (const i of [-1, 1]) {
			const x = i * (a.width / 2 - 0.05);
			f.rod(
				wood,
				[x, s.level + 0.92, -s.from],
				[x, (next?.level ?? s.level) + 0.92, -s.to],
				0.11,
			);
		}
	}
}
