/** Which part of the skin is which panel, what each is of, and how it meets the next one. */
import { mix, smooth } from "../vector";
import { K, type Hull, type Panels } from "./body";
import { LATER, type Frame } from "./frame";
import type { StuffName } from "./kit";
import type { Joint } from "./panels";

const base = (panel: string) => panel.replace(/\.[LR]$/, ".");
export const stuffOf = (f: Frame, panel: string): StuffName => {
	const own = base(panel);
	if (/glass|screen/.test(own)) return "glass";
	if (own === "garnish") return "gloss";
	if (own === "cowl" || own === "clad" || own === "pillar." || own === "liner")
		return "trim";
	if (own === "bumper" || own === "bumper2")
		return f.v.clad === "bumpers" && f.v.bumper !== "bar" ? "trim" : "paint";
	return "paint";
};
export const jointOf = (panel: string, next: string | undefined): Joint => {
	const [own, other] = [base(panel), next && base(next)];
	if (/glass|screen/.test(own))
		return { half: 0.004, sink: 0.004, deep: 0.012 };
	if (own === "cowl") return { half: 0, sink: 0.006, deep: 0.01 };
	if (!other) return { half: 0, sink: 0, deep: 0.03 };
	if (/glass|screen/.test(other)) return { half: 0.002, sink: 0, deep: 0.02 };
	return { half: 0.0022, sink: 0, deep: 0.016 };
};

/** Which panel each face of the net belongs to. */
export function carPanels(f: Frame, h: Hull): Panels {
	const { v } = f;
	const [A, D] = [h.at("A"), h.at("D")];
	const has = (name: string) => h.columns.some((c) => c.name === name);
	const [d0, b] = [has("door") ? h.at("door") : A, has("B") ? h.at("B") : D];
	const c1 = has("C") ? h.at("C") : b;
	const last = h.count - K;
	const [lampEnd, tailStart] = [
		has("lamp") ? h.at("lamp") : K + 1,
		has("tail") ? h.at("tail") : last - 1,
	];
	const [w0, w1] = [h.at("A+"), h.at("D-")];
	const archEnd = h.columns.findIndex((c) => c.b >= 1 - 1e-6) + K;
	const bonnet = A > K;
	const gate = !f.boot;
	const hidden = v.panes === "front";
	/** (The windscreen of one that has no long bonnet reaches further down.) */
	const upright = v.cowl < 0;
	const barred = v.bumper === "bar";
	/** Clear of the pillar between two windows. */
	const isPillar = (c: number) =>
		(has("B-") && c >= h.at("B-") && c < h.at("B+")) ||
		(has("C-") && c >= h.at("C-") && c < h.at("C+")) ||
		(has("door-") && c >= h.at("door-") && c < h.at("door+"));
	const doorOf = (c: number) =>
		c >= d0 && c < b ? "door1." : c >= b && c < c1 ? "door2." : undefined;
	return {
		wall(c, l) {
			if (c < lampEnd) {
				if (l === 0 || (barred && l < 2)) return "clad";
				if (l < 3) return "bumper";
				if (l === 3)
					// (Round a lamp that lies in the wing the bumper comes up to it from before.)
					return c >= (["oval", "swept"].includes(v.lamp) ? K : K - 1)
						? "wing."
						: "bumper";
				// (What reaches up under the bonnet stays where it is when that opens.)
				if (c < 3)
					return bonnet && !["board", "mouth"].includes(v.grille)
						? "bonnet"
						: "body";
				return bonnet ? "wing." : "body";
			}
			if (c < archEnd && l < 3) return l === 0 || barred ? "clad" : "bumper";
			if (!f.loaded) {
				if (c >= last) {
					const centre = c > last;
					if (l < 3) return l === 0 || (barred && l < 2) ? "clad" : "bumper2";
					if (["band", "rings"].includes(v.tail) && l === 3) return "body";
					if (v.tail === "wide" && l === 3) return "garnish";
					return centre ? "lid" : "body";
				}
				if (c >= tailStart)
					return l > 2
						? v.tail === "wide" && l === 3
							? "garnish"
							: "body"
						: l === 0 || barred
							? "clad"
							: "bumper2";
				const lastArch = h.columns.findIndex((q) => q.b >= 4 - 1e-6) + K;
				if (c >= lastArch && l < 3)
					return l === 0 || barred ? "clad" : "bumper2";
			} else if (c >= last) return "body";
			if (v.clad === "arches" && l === 0) {
				const at = h.columns[c - K]?.b ?? 0;
				if (Math.floor(at + 1e-6) % 2) return "clad";
			}
			if (l === 0 && v.clad !== "none" && v.clad !== "arches") return "clad";
			if (l === 1 && v.clad === "bumpers" && c < last) return "clad";
			if (c < d0) return bonnet ? "wing." : "body";
			if (l === 0 && !f.over) return "body";
			return doorOf(c) ?? "body";
		},
		cabin(c, g) {
			if (c >= 0 && c < K)
				return c === K - 1
					? "body"
					: g === 1 || (g === 0 && upright)
						? "screen"
						: g === 0
							? "cowl"
							: "body";
			if (c < 0) {
				if (c === -K) return "body";
				if (g === 1)
					return f.loaded ? "backglass" : gate ? "lidglass" : "backglass";
				return gate && !f.loaded
					? "lid"
					: g === 0 && !f.loaded
						? "cowl"
						: "body";
			}
			if (c < w0 || c >= w1) return "body";
			const door = doorOf(c);
			const behind = c >= b;
			if (g === 1)
				return hidden && behind
					? (door ?? "body")
					: isPillar(c)
						? "pillar."
						: door === "door1."
							? "glass1."
							: door
								? "glass2."
								: c < d0
									? "glass0."
									: "glass3.";
			return door ?? "body";
		},
		bonnet: (_, i) => (bonnet && i < 3 ? "bonnet" : "wing."),
		lid: (_, i) => (i < 3 ? "lid" : "body"),
		roof: "body",
	};
}

/** What stands along the side of the cabin: the feet of its pillars and the edges of its doors. */
export function anchorsOf(
	f: Frame,
	wall: { from: number; to: number; bows: readonly [number, number] },
) {
	const { v, front, rear } = f;
	const arch = front.r;
	const [first, last] = [wall.from - wall.bows[0], wall.to + wall.bows[1]];
	const a = Math.min(f.a, first);
	const d = Math.max(f.d, last);
	const thick = mix(0.085, 0.075, v.round);
	const behind = front.z - arch * 1.02 - (v.vents === "wings" ? 0.2 : 0.06);
	const least = v.vents === "wings" ? LATER : 0.24;
	const door = f.over ? undefined : a - behind > least ? behind : undefined;
	const start = door ?? a;
	const four = v.doors === "4";
	const span = start - d;
	const b = f.loaded
		? four && span > 1.75
			? start - span * 0.51
			: undefined
		: four
			? Math.max(start - 1.14, start - span * 0.5)
			: Math.max(start - 1.32, start - span * 0.72);
	const c =
		four && b !== undefined && !f.loaded
			? Math.max(b - 0.92, d + 0.16, rear.z + arch * 0.1)
			: undefined;
	const back = f.loaded
		? 0.1
		: f.boot
			? mix(0.34, 0.5, smooth(45, 72, v.back))
			: mix(0.2, 0.16, v.round);
	const list: { name: string; top: number; b?: number }[] = [
		{ name: "A", top: a },
		{ name: "D", top: d },
		{ name: "A+", top: a - thick },
		// (Where hardly any window would be left behind the last door, that one ends before the edge of the door.)
		{
			name: "D-",
			top:
				c !== undefined
					? c - d - back > 0.24
						? d + back
						: Math.max(c + 0.05, d + 0.12)
					: Math.min(d + back, (b ?? start) - 0.12),
		},
	];
	const free = first - (front.z + arch);
	if (free > 0.14)
		list.push({
			name: "lamp",
			top: first - mix(f.nosed, free, 0.5),
			b: Math.min(0.62, 0.24 / free),
		});
	if (!f.loaded) {
		const room = rear.z - arch - last;
		if (room > 0.12)
			list.push({ name: "tail", top: last + Math.min(0.2, room * 0.6) });
	}
	if (door !== undefined)
		list.push(
			{ name: "door-", top: door + 0.03 },
			{ name: "door", top: door, b: 2.08 },
			{ name: "door+", top: door - 0.03 },
		);
	else if (!f.over) list[0]!.b = 2.08;
	if (b !== undefined) {
		const long = front.z - arch - (rear.z + arch);
		const own = f.loaded
			? undefined
			: 2 + Math.min(0.94, (front.z - arch - b) / long);
		list.push(
			{ name: "B-", top: b + 0.045 },
			{ name: "B", top: b, b: own },
			{ name: "B+", top: b - 0.045 },
		);
	}
	if (c !== undefined && b !== undefined) {
		const over = rear.z + arch - c;
		list.push({ name: "C", top: c, b: over > -0.05 ? 3.13 : undefined });
		if (c - (d + back) > 0.24)
			list.push({ name: "C-", top: c + 0.035 }, { name: "C+", top: c - 0.035 });
	}
	return list;
}
