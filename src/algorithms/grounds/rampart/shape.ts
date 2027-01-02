import { gap } from "../../castle/ground";
import { stakes } from "../../castle/timber";
import type { Of } from "../../house/pieces";
import { counted } from "../../limits";
import { randomOf } from "../../random";
import { mix, type V } from "../../vector";
import { beam, Kit, stone, tile } from "../han-market/kit";
import { finishes, portal, stair, tower } from "./buildings";
import { granite } from "./watchtower";
import { along } from "./fixtures";
import { offset } from "./profile";
import { batter, frontage } from "./sections";
import type { Cut, Plan, Span } from "./types";
import { lime } from "../../edo/build";

const vertex = (at: Cut, d: number, y: number): V => {
	const [x, z] = offset(at, d);
	return [x, y, z];
};
function wall(k: Kit, p: Plan, s: Span, first: boolean, last: boolean) {
	const { a, b, low, high, gate } = s;
	const style = p.options.style;
	const fabric = finishes[style];
	const spring = gate ? gate.sill + gate.clear : undefined;
	const depth = (u: number) =>
		gate
			? p.crest
			: style === "japanese"
				? p.crest + batter(5 * u, 5, 0.25)
				: mix(p.crest, p.foot, u);
	const course = (u: number, v: number, c: Of) => {
		const at = (end: Cut, y: number, r: number, sign: number) =>
			vertex(end, sign * depth(r), mix(y, spring ?? end.base, r));
		for (const i of [-1, 1])
			k.face(
				c,
				at(a, low, u, i),
				at(b, high, u, i),
				at(b, high, v, i),
				at(a, low, v, i),
			);
		const cap = (q: Cut, y: number) =>
			k.face(
				c,
				at(q, y, u, 1),
				at(q, y, u, -1),
				at(q, y, v, -1),
				at(q, y, v, 1),
			);
		if (first) cap(a, low);
		if (last) cap(b, high);
	};
	if (style === "japanese" && !gate) {
		for (let i = 0; i < 6; i++) course(i / 6, (i + 1) / 6, fabric);
	} else if (style === "great-wall" && !gate) {
		course(0, 0.76, fabric);
		course(0.76, 1, granite);
	} else if (style === "han" && !gate) {
		course(0, 0.88, fabric);
		course(0.88, 1, stone);
	} else course(0, 1, fabric);
	const deck = style === "timber" ? beam : stone;
	k.face(
		deck,
		vertex(a, p.crest, low),
		vertex(b, p.crest, high),
		vertex(b, -p.crest, high),
		vertex(a, -p.crest, low),
	);
	if (spring !== undefined)
		k.face(
			fabric,
			vertex(a, -p.crest, spring),
			vertex(b, -p.crest, spring),
			vertex(b, p.crest, spring),
			vertex(a, p.crest, spring),
		);
}

/** Sweep both margins through the same mitres as the walk. */
function rail(
	k: Kit,
	s: Span,
	inner: number,
	outer: number,
	y: number,
	h: number,
	c: Of,
	first: boolean,
	last: boolean,
) {
	const { a, b } = s;
	const l = s.low + y,
		r = s.high + y;
	const side = (d: number) =>
		k.face(
			c,
			vertex(a, d, l),
			vertex(b, d, r),
			vertex(b, d, r + h),
			vertex(a, d, l + h),
		);
	side(inner);
	side(outer);
	k.face(
		c,
		vertex(a, outer, l + h),
		vertex(b, outer, r + h),
		vertex(b, inner, r + h),
		vertex(a, inner, l + h),
	);
	const close = (q: Cut, base: number) =>
		k.face(
			c,
			vertex(q, outer, base),
			vertex(q, inner, base),
			vertex(q, inner, base + h),
			vertex(q, outer, base + h),
		);
	if (first) close(a, l);
	if (last) close(b, r);
}

function defences(k: Kit, p: Plan, i: number, detail: number, caps: boolean) {
	const w = p.sections[i]!,
		style = p.options.style;
	const chance = randomOf(
		p.seed,
		Math.round(w.a[0] * 100),
		Math.round(w.a[1] * 100),
	);
	const towers =
		style === "great-wall"
			? p.towers.filter((t) => t.section === i && !t.corner)
			: [];
	const chamber = (span?: Span) =>
		span &&
		towers.some(
			(t) =>
				Math.abs((along(w, span.a.at) + along(w, span.b.at)) / 2 - t.along) <
				t.radius,
		);
	const access = p.access.find((a) => a.section === i);
	const start = caps || (!i && !p.closed),
		end = caps || (!p.closed && i === p.sections.length - 1);
	const r = p.crest;
	const opening = (s: Span | undefined) =>
		s &&
		access &&
		Math.abs((along(w, s.a.at) + along(w, s.b.at)) / 2 - access.along) <
			access.width / 2 + 0.21;
	for (const [j, s] of w.spans.entries()) {
		const prev = w.spans[j - 1],
			next = w.spans[j + 1];
		const first = !j && start,
			last = !next && end;
		const { a, b, low, high, gate } = s;
		wall(
			k,
			p,
			s,
			first || !!(!gate && prev?.gate),
			last || !!(!gate && next?.gate),
		);
		const c = finishes[style];
		const capA = first || !!chamber(prev) || !!(prev && prev.high !== low),
			capB = last || !!chamber(next) || !!(next && next.low !== high);
		if (prev && capA)
			k.face(
				stone,
				vertex(a, r, prev.high),
				vertex(a, -r, prev.high),
				vertex(a, -r, low),
				vertex(a, r, low),
			);
		if (chamber(s)) continue;
		if (!opening(s))
			rail(
				k,
				s,
				-r,
				-r + 0.34,
				0,
				0.72,
				style === "timber" ? beam : c,
				capA || !!opening(prev),
				capB || !!opening(next),
			);
		const x = offset(a, r),
			z = offset(b, r);
		const len = gap(x, z);
		const f = k.local(
			(x[0] + z[0]) / 2,
			(low + high) / 2,
			(x[1] + z[1]) / 2,
			Math.atan2(...w.out),
		);
		if (style === "timber") {
			stakes(
				{ out: k.part.shape, chance, detail },
				f.f,
				[-len / 2, len / 2],
				1.57,
				gate ? 0.22 : Math.max(low - a.base, high - b.base),
				beam,
			);
			continue;
		}
		if (style === "japanese") {
			rail(k, s, r - 0.45, r, 0, 1.65, lime, capA, capB);
			rail(k, s, r - 0.54, r + 0.09, 1.65, 0.23, tile, capA, capB);
			continue;
		}
		rail(k, s, r - 0.56, r, 0, 0.68, c, capA, capB);
		if (!len) continue;
		// Crenels have a fixed pitch across short treads and level landings.
		const from = along(w, x),
			to = along(w, z);
		const pitch =
			style === "stone" ? 1.55 : style === "great-wall" ? 1.86 : 2.05;
		for (let m = Math.floor(from / pitch); m <= Math.floor(to / pitch); m++) {
			const l = Math.max(from, (m + 0.17) * pitch),
				h = Math.min(to, (m + 0.83) * pitch);
			if (h - l < 0.002) continue;
			const centre = (l + h) / 2;
			const at = f.local(
				(centre - (from + to) / 2) * (w.out[1] * w.on[0] - w.out[0] * w.on[1]),
				(high - low) * ((centre - from) / len - 0.5),
				-0.28,
			);
			if (style === "great-wall" && detail > 0 && h - l > 0.64) {
				// Leave a sight slit in the outer breastwork.
				const width = (h - l - 0.14) * 0.5;
				for (const sign of [-1, 1])
					at.block(c, sign * (width + 0.14) * 0.5, 1.005, 0, width, 0.73, 0.54);
				at.block(c, 0, 0.822, 0, 0.14, 0.35, 0.54);
			} else at.block(c, 0, 1.005, 0, h - l, 0.73, 0.54);
			if (detail > 0)
				at.block(
					style === "great-wall" ? granite : style === "stone" ? stone : tile,
					0,
					1.4,
					0,
					h - l,
					0.1,
					0.61,
				);
		}
	}
}

function section(p: Plan, i: number, detail: number, caps: boolean) {
	const k = new Kit(),
		w = p.sections[i]!;
	defences(k, p, i, detail, caps);
	for (const g of p.gates) if (g.section === i) portal(k, p, g, detail);
	for (const t of p.towers) if (t.section === i) tower(k, p, t, detail);
	for (const a of p.access) if (a.section === i) stair(k, a);
	const front = frontage(w, 0);
	front.y = p.ground(front.x, front.z);
	return { ...k.part, front };
}

/** Full run, in world coordinates. Only the two free ends have end faces. */
export function rampartShape(p: Plan, detail = 2) {
	counted("detail", detail, 0, 2);
	return p.sections.map((_, i) => section(p, i, detail, false));
}
/** Detach a section, keeping its fittings and closing its own cut ends. */
export function rampartSection(p: Plan, i: number, detail = 2) {
	counted("section", i, 0, p.sections.length - 1);
	counted("detail", detail, 0, 2);
	return section(p, i, detail, true);
}
