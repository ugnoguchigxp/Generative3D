/** Rooftop equipment, fire escapes and stone trim above the shops. */
import {
	bar,
	board,
	frame,
	point,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import { levelOf, type Building, type Side } from "../nyc";
import { frontage } from "./row";
import { wallOf } from "../nyc/writer";
import { skins } from "../nyc/kinds";
import type { City } from "./index";
export const dark: Of = { stuff: "iron", tint: [0.16, 0.19, 0.19] };
export const sill: Of = { stuff: "concrete", tint: [0.67, 0.61, 0.52] };

export function roofTank(out: Built, f: Frame) {
	for (const s of [-1, 1]) {
		const a = s * 1.03;
		for (const z of [-1.03, 1.03]) {
			board(out, f, [a - 0.09, 0, z - 0.09], [a + 0.09, 2.37, z + 0.09], dark);
			bar(out, f, [a, 0.12, z], [-a, 2.29, z], 0.058, 0.065, dark);
			bar(out, f, [a, 0.12, z], [a, 2.29, -z], 0.058, 0.065, dark);
		}
		board(out, f, [-1.89, 2.29, a - 0.09], [1.89, 2.46, a + 0.09], dark);
	}
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.025, 2.45],
			[1.72, 2.45],
			[1.76, 2.48],
			[1.76, 6.48],
		],
		{ stuff: "planks", tint: [0.47, 0.34, 0.245] },
		32,
	);
	for (let i = 0; i < 8; i++) {
		const y = 2.52 + i * 0.55;
		turned(
			out,
			f,
			[0, y, 0],
			[
				[1.75, 0],
				[1.8, 0.013],
				[1.8, 0.075],
				[1.75, 0.087],
			],
			dark,
			32,
		);
	}
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[1.7, 6.4],
			[1.94, 6.47],
			[0.04, 7.58],
			[0, 7.58],
		],
		dark,
		32,
	);
	turned(
		out,
		f,
		[0.5, 0, 0],
		[
			[0.094, 0],
			[0.094, 2.5],
		],
		dark,
	);
	for (const x of [-0.21, 0.21])
		board(out, f, [x - 0.03, 0, 1.82], [x + 0.03, 6.5, 1.88], dark);
	for (let i = 0; i < 20; i++)
		board(
			out,
			f,
			[-0.23, 0.23 + i * 0.31, 1.833],
			[0.23, 0.265 + i * 0.31, 1.876],
			dark,
		);
	for (const x of [-0.21, 0.21])
		for (const y of [2.5, 5.86])
			board(out, f, [x - 0.035, y, 1.69], [x + 0.035, y + 0.08, 1.89], dark);
}
const nickel: Of = { stuff: "iron", tint: [0.54, 0.58, 0.61] };
const band: Of = { stuff: "iron", tint: [0.235, 0.27, 0.29] };
const sandstone: Of = { stuff: "ashlar", tint: [0.62, 0.53, 0.43] };

/** A glass tower has fins spanning several panes and a deeper cap at every setback. */
function fins(
	out: Built,
	f: Frame,
	b: Building,
	count: number,
	pitch: number,
	first: number,
	last: number,
) {
	const bottom = levelOf(b, first),
		top = levelOf(b, last);
	const long = pitch * count;
	const glass = b.skin === "curtain" || b.skin === "clear";
	const frame = glass ? nickel : sill;
	const trim = glass ? band : dark;
	const step = glass ? 3 : 4;
	if (glass)
		for (let i = first + 1; i < last; i++) {
			const y = levelOf(b, i);
			board(out, f, [0, y - 0.22, -0.095], [long, y + 0.08, 0.083], trim);
			board(out, f, [0, y + 0.04, 0.082], [long, y + 0.117, 0.186], frame);
		}
	for (let i = 0; i <= count; i++) {
		const major = i % step === 0 || i === count;
		if (!major && !glass) continue;
		const d = major ? 0.365 : 0.104,
			w = major ? 0.138 : 0.046;
		const x = Math.max(w, Math.min(long - w, i * pitch));
		board(
			out,
			f,
			[x - w, bottom, -0.12],
			[x + w, top, d],
			major ? trim : frame,
		);
		if (major) {
			board(
				out,
				f,
				[x - w - 0.019, bottom, d - 0.014],
				[x + w + 0.019, top, d + 0.054],
				frame,
			);
			board(
				out,
				f,
				[x - 0.027, bottom, d + 0.045],
				[x + 0.027, top, d + 0.069],
				trim,
			);
		}
	}
	for (const y of [bottom, top]) {
		board(out, f, [0, y - 0.16, -0.07], [long, y + 0.08, 0.425], trim);
		board(out, f, [0, y + 0.075, -0.04], [long, y + 0.16, 0.49], frame);
	}
	// A maintenance screen just above a low podium.
	if (last < b.floors && last >= 3 && last < 10 && glass) {
		for (let j = 0; j < count; j += 2) {
			const x = (j + 0.5) * pitch;
			board(
				out,
				f,
				[x - 0.048, top, -0.048],
				[x + 0.048, top + 0.97, 0.066],
				band,
			);
		}
		for (let i = 0; i < 5; i++)
			board(
				out,
				f,
				[0, top + 0.235 + i * 0.154, -0.035],
				[long, top + 0.304 + i * 0.154, 0.125],
				nickel,
			);
	}
}

function cornice(
	out: Built,
	f: Frame,
	span: number,
	top: number,
	pitch: number,
) {
	const n = Math.max(1, Math.round(span / pitch));
	board(out, f, [0, top - 0.29, -0.07], [span, top + 0.21, 0.245], dark);
	board(out, f, [0, top - 0.34, -0.105], [span, top - 0.245, 0.34], sandstone);
	board(out, f, [0, top + 0.19, -0.08], [span, top + 0.29, 0.48], sill);
	board(out, f, [0, top + 0.29, -0.055], [span, top + 0.366, 0.535], dark);
	for (let i = 0; i < n; i++) {
		const x = ((i + 0.5) * span) / n;
		board(
			out,
			f,
			[x - 0.109, top - 0.23, 0.231],
			[x + 0.109, top + 0.19, 0.396],
			sandstone,
		);
	}
}

const ivory: Of = { stuff: "paint", tint: [0.82, 0.775, 0.66] };
const bronze: Of = { stuff: "iron", tint: [0.42, 0.345, 0.23] };

/** The arch fills the top corners of the rectangular reveal. Its underside reaches back to the pane. */
function fanlight(out: Built, f: Frame, a: number, e: number, head: number) {
	const x = (a + e) / 2,
		r = (e - a) / 2;
	const rise = Math.min(0.55, r * 0.69),
		spring = head - rise;
	const curve = (i: number, z: number) => {
		const t = (i * Math.PI) / 12;
		return [x - Math.cos(t) * r, spring + Math.sin(t) * rise, z] as const;
	};
	for (let i = 0; i < 12; i++) {
		const l = curve(i, 0.042),
			q = curve(i + 1, 0.042);
		quad(
			out,
			f,
			[l, q, [q[0], head + 0.135, 0.042], [l[0], head + 0.135, 0.042]],
			ivory,
		);
		quad(out, f, [curve(i, -0.237), curve(i + 1, -0.237), q, l], sill);
		bar(out, f, l, q, 0.124, 0.14, ivory, [0, 0, 1]);
		if (i === 3 || i === 9)
			bar(out, f, [x, spring, -0.09], curve(i, -0.09), 0.037, 0.038, bronze);
	}
	board(
		out,
		f,
		[a, spring - 0.03, -0.236],
		[e, spring + 0.025, -0.076],
		bronze,
	);
	board(
		out,
		f,
		[x - 0.107, head - 0.089, 0.037],
		[x + 0.107, head + 0.21, 0.174],
		sill,
	);
}
function colonnade(
	out: Built,
	f: Frame,
	n: number,
	pitch: number,
	bottom: number,
	height: number,
) {
	const long = n * pitch;
	for (const y of [0.08, 0.36])
		board(
			out,
			f,
			[0, bottom + y, -0.015],
			[long, bottom + y + 0.094, 0.276],
			ivory,
		);
	board(out, f, [0, bottom + 0.176, 0], [long, bottom + 0.36, 0.15], bronze);
	for (let j = 0; j <= n; j++) {
		const x = Math.max(0.25, Math.min(long - 0.25, j * pitch));
		turned(
			out,
			f,
			[x, bottom, 0.064],
			[
				[0.213, 0.405],
				[0.213, 0.565],
				[0.162, 0.612],
				[0.142, 0.686],
				[0.123, height - 0.356],
				[0.18, height - 0.32],
				[0.187, height - 0.227],
				[0.236, height - 0.18],
				[0.236, height + 0.08],
			],
			ivory,
			10,
		);
		board(
			out,
			f,
			[x - 0.246, bottom + height - 0.141, -0.02],
			[x + 0.246, bottom + height + 0.08, 0.345],
			sill,
		);
	}
}

/** A fire escape needs two windows, with neither projecting signs nor air conditioners in its way. */
function landing(f: Frame, city: City, count: number, pitch: number) {
	const signs = city.stores
		.filter((s) => s.blade)
		.map((s) => point(s.f, [s.width / 2 - 0.45, 0, 0]));
	for (const offset of [0, -1, 1, -2, 2]) {
		const x = (Math.round(count * 0.44) + offset) * pitch;
		const [a, , z] = point(f, [x, 0, 0]);
		if (
			x > 3 &&
			x < count * pitch - 3 &&
			signs.every(([sx, , sz]) => Math.hypot(sx - a, sz - z) > 2.43)
		)
			return x;
	}
	return -10;
}

/** Match architectural trim to the actual bays, including the first floor above a wider base. */
export function streetWalls(out: Built, city: City) {
	const { lots, roads } = city;
	for (const lot of lots) {
		const { x, z, quarter, near, castIron, building: b } = lot;
		if (!near || Math.hypot(x - roads.avenue / 2, z - roads.street / 2) > 100)
			continue;
		const site = frame([x, 0, z], (quarter * Math.PI) / 2);
		for (const side of Object.keys(b.streets) as Side[]) {
			const view = frontage(lot, side, roads);
			if (!view) continue;
			const skin = skins[b.skin];
			for (const tier of b.tiers) {
				const start = Math.max(1, tier.from);
				if (start >= tier.to) continue;
				const wall = wallOf(tier, side);
				const f = within(site, wall.at(0, 0, 0), (view.turn * Math.PI) / 2);
				const count = Math.max(1, Math.round(wall.long / b.bay));
				const pitch = wall.long / count;
				if (b.skin !== "brick") {
					fins(out, f, b, count, pitch, start, tier.to);
					continue;
				}
				const [below, above] = skin.band;
				const pier = skin.pier[0] * 0.5;
				const bottom = levelOf(b, start),
					top = levelOf(b, tier.to);
				const atEdge =
					Math.abs(wall.at(0, 0, 0)[view.turn % 2 ? 0 : 2]) >
					(view.turn % 2 ? b.width : b.depth) * 0.5 - 0.05;
				const stairs =
					atEdge && start === 1 && tier.to >= 4 && tier.to <= 9 && count >= 5
						? landing(f, city, count, pitch)
						: -10;
				if (stairs >= 0) fireEscape(out, within(f, [stairs, 0, 0]), b, tier.to);
				const trim = castIron ? ivory : b.seed % 2 === 0 ? sandstone : sill;
				// Paired pilasters break up long runs of brick. Capitals support the projecting cornice.
				const step = 2 + (b.seed % 3);
				if (!castIron)
					for (let k = 0; k <= count; k++) {
						if (k % step && k !== count) continue;
						const x = Math.min(wall.long - 0.35, Math.max(0.35, k * pitch));
						board(
							out,
							f,
							[x - 0.22, bottom, -0.07],
							[x + 0.22, top - 0.31, 0.135],
							{ stuff: "brick", tint: [0.48, 0.31, 0.245] },
							{ laid: true },
						);
						for (const y of [bottom + 0.26, top - 0.56])
							board(
								out,
								f,
								[x - 0.303, y, 0],
								[x + 0.303, y + 0.22, 0.236],
								trim,
							);
					}
				board(
					out,
					f,
					[0, bottom, -0.11],
					[wall.long, bottom + 0.18, 0.26],
					trim,
				);
				if (tier.to === b.floors || atEdge)
					cornice(out, f, wall.long, top, pitch / 3);
				const pipe = wall.long - 0.31;
				if (!castIron && wall.long > 14) {
					board(
						out,
						f,
						[pipe - 0.059, bottom, 0.153],
						[pipe + 0.059, top - 0.24, 0.276],
						band,
					);
					for (let i = start; i < tier.to; i++) {
						const y = levelOf(b, i) + 0.92;
						board(
							out,
							f,
							[pipe - 0.093, y, -0.04],
							[pipe + 0.093, y + 0.069, 0.308],
							dark,
						);
					}
				}
				for (let i = start; i < Math.min(tier.to, 10); i++) {
					if (castIron)
						colonnade(out, f, count, pitch, levelOf(b, i), b.storey);
					const foot = levelOf(b, i) + above,
						head = levelOf(b, i + 1) - below;
					for (let j = 0; j < count; j++) {
						const a = j * pitch + pier,
							e = (j + 1) * pitch - pier;
						const middle = (a + e) / 2;
						board(
							out,
							f,
							[a - 0.085, foot - 0.122, -0.245],
							[e + 0.085, foot, 0.153],
							trim,
						);
						if (castIron) fanlight(out, f, a, e, head);
						else
							board(
								out,
								f,
								[a - 0.063, head, -0.245],
								[e + 0.063, head + 0.133, 0.08],
								trim,
							);
						const y = foot + (head - foot) * 0.46;
						board(out, f, [a, y, -0.243], [e, y + 0.064, -0.105], dark);
						board(
							out,
							f,
							[middle - 0.032, foot, -0.243],
							[middle + 0.032, head, -0.129],
							dark,
						);
						if (
							(i * 71 + j * 31 + b.seed) % 9 === 0 &&
							Math.abs(middle - stairs) > 2.8
						) {
							board(
								out,
								f,
								[a, foot, -0.24],
								[a + 0.74, foot + 0.36, 0.356],
								sill,
							);
							for (let k = 0; k < 4; k++)
								board(
									out,
									f,
									[a + 0.07, foot + 0.052 + k * 0.066, 0.356],
									[a + 0.57, foot + 0.093 + k * 0.066, 0.37],
									dark,
								);
						}
					}
				}
			}
		}
	}
}
export function fireEscape(out: Built, f: Frame, b: Building, last = b.floors) {
	const post = (
		a: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
	) => board(out, f, [a, y, z], [a + w, y + h, z + d], dark);
	for (let floor = 1; floor < last; floor++) {
		const y = levelOf(b, floor);
		if (floor === 1) post(-1.98, y, 0, 3.96, 0.085, 1.08);
		else {
			// A stair opening between two landings and a clear strip against the wall.
			post(-1.98, y, 0, 3.96, 0.085, 0.26);
			post(-1.98, y, 0.26, 0.59, 0.085, 0.82);
			post(1.35, y, 0.26, 0.63, 0.085, 0.82);
			post(-1.39, y, 0.92, 2.74, 0.085, 0.16);
		}
		post(-1.98, y + 1, 0.99, 3.96, 0.058, 0.05);
		for (let i = 0; i <= 24; i++)
			post(-1.98 + i * 0.163, y, 1, 0.034, 1, 0.035);
		for (const x of [-1.96, 1.91]) {
			post(x, y + 1, 0, 0.05, 0.058, 1.02);
			bar(out, f, [x, y - 0.72, 0], [x, y, 1.02], 0.062, 0.065, dark);
		}
		if (floor + 1 < last) {
			for (const z of [0.27, 0.88])
				bar(out, f, [-1.4, y, z], [1.35, y + b.storey, z], 0.074, 0.084, dark);
			for (let i = 1; i < 14; i++)
				post(
					-1.51 + (2.75 * i) / 14,
					y + (b.storey * i) / 14,
					0.26,
					0.23,
					0.042,
					0.64,
				);
		}
	}
}
