import { counted, listed, seeded, within } from "../limits";
import { about, add, length, scale, sub, type V } from "../vector";
import {
	Kit,
	origin,
	paints,
	pi,
	radial,
	up,
	type Body,
	type Detail,
	type Mount,
	type Unit,
} from "./kit";
import { orbiter, ship, tank } from "./craft";
import { fit } from "./fit";
import { fairing, head } from "./heads";
import { stage } from "./stages";
import { presets } from "./presets";
import { spacecraft, dimensions, isSpacecraft } from "./spacecraft";
import type { Bounds, Part, Rocket, RocketName, Values } from "./types";

export type { Part, Rocket, RocketName, Values };
export type { Body, Unit, Surface, Detail } from "./kit";
export const rocketNames = Object.keys(presets) as RocketName[];
/** Resize the recipe before computing supports. Directions and counts are unitless. */
export function partsOf(name: RocketName, factor = 1): Part[] {
	if (!Object.hasOwn(presets, name))
		throw new RangeError("unknown preset " + name);
	within("scale", factor, 1e-6, 1e6);
	const parts: Part[] = structuredClone(presets[name]);
	if (factor === 1) return parts;
	for (const p of parts) {
		const [diameter, height] = defaults[p.of];
		p.diameter = (p.diameter ?? diameter) * factor;
		p.height = (p.height ?? height) * factor;
		for (const key of [
			"gap",
			"bell",
			"recess",
			"straight",
			"thickness",
		] as const) {
			const value = p[key];
			if (value !== undefined) p[key] = value * factor;
		}
		if (p.profile)
			p.profile = p.profile.map(([x, y]) => [x * factor, y * factor]);
		if (p.shift) p.shift = scale(p.shift, factor);
		if (p.motion?.slide) p.motion.slide = scale(p.motion.slide, factor);
		for (const mount of Object.values(p.mounts ?? {}))
			mount.point = scale(mount.point, factor);
	}
	return parts;
}
const defaults: Record<Part["of"], [number, number]> = {
	...dimensions,
	stage: [2, 8],
	fairing: [2, 4],
	nose: [2, 2],
	"external-tank": [8.4, 46.9],
	"winged-orbiter": [4.9, 37.2],
	"side-booster": [3.71, 43.5],
	ship: [9, 50],
	probe: [1.75, 1.85],
	kick: [1.55, 2.2],
	tower: [1.25, 6],
	capsule: [3.9, 8],
	pencil: [0.018, 0.23],
	stick: [0.016, 1.42],
	experimental: [0.3, 2.93],
	exhibit: [1.7, 17],
	asset: [2, 4],
};
function vector(label: string, v: V) {
	listed(label, v, 3, 3);
	for (const a of v) within(label, a, -1000, 1000);
}
function check(p: Part) {
	const name = p.id;
	if (
		!/^[a-z][a-z0-9-]{0,63}$/.test(name) ||
		typeof name !== "string" ||
		name === "rocket"
	)
		throw new RangeError("invalid part id " + name);
	if (!Object.hasOwn(defaults, p.of))
		throw new RangeError(name + " unknown part " + p.of);
	for (const [key, value] of Object.entries(p))
		if (value === null && key !== "parent")
			throw new RangeError(name + " invalid " + key);
	const [d, l] = defaults[p.of],
		r = (p.diameter ?? d) / 2,
		h = p.height ?? l;
	within(name + " diameter", p.diameter ?? d, 0.01, 24);
	within(name + " height", h, 0.03, 150);
	if (p.at !== undefined) listed(name + " at", p.at, 2, 2);
	if (p.gap !== undefined) within(name + " gap", p.gap, 0, 100);
	if (p.shift !== undefined) vector(name + " shift", p.shift);
	if (p.yaw !== undefined) within(name + " yaw", p.yaw, -1000, 1000);
	if (p.wear !== undefined || p.mark !== undefined) {
		if (p.profile || (p.of !== "stage" && p.of !== "ship"))
			throw new RangeError(name + " finish needs a cylindrical shell");
		if (p.wear !== undefined) within(name + " wear", p.wear, 0, 1);
		if (
			p.mark !== undefined &&
			(typeof p.mark !== "string" || !/^[A-Z0-9-]{1,12}$/.test(p.mark))
		)
			throw new RangeError(name + " invalid mark");
	}
	if (p.color !== undefined && !Object.hasOwn(paints, p.color))
		throw new RangeError(name + " color " + p.color);
	if (p.engines !== undefined) counted(name + " engines", p.engines, 0, 48);
	if (p.grids !== undefined) counted(name + " grids", p.grids, 0, 6);
	if (p.bell !== undefined) within(name + " bell", p.bell, 0.001, 24);
	if (p.recess !== undefined) within(name + " recess", p.recess, 0, h * 0.8);
	if (p.straight !== undefined)
		within(name + " straight", p.straight, 0.001, h - 0.001);
	if (p.thickness !== undefined)
		within(
			name + " thickness",
			p.thickness,
			0.00001,
			Math.min(0.4 * r, 0.5 * (h - (p.straight ?? 0.43 * h))),
		);
	if (p.motion) {
		if (p.motion.slide) vector(name + " slide", p.motion.slide);
		if (p.motion.hinge) {
			vector(name + " hinge", p.motion.hinge);
			within(name + " axis length", length(p.motion.hinge), 0.999999, 1.000001);
			within(name + " turn", p.motion.turn!, -2 * pi, 2 * pi);
		} else if (p.motion.turn !== undefined)
			throw new RangeError(name + " missing hinge");
	}
	for (const [key, m] of Object.entries(p.mounts ?? {})) {
		vector(name + " " + key, m.point);
		within(name + " " + key, m.yaw, -1000, 1000);
	}
	if (p.profile) {
		if (p.of !== "stage" || p.style === "heavy" || p.style === "truss")
			throw new RangeError(name + " profile requires a closed stage");
		listed(name + " profile", p.profile, 2, 128);
		let previous = -1;
		for (const [x, y] of p.profile) {
			within(name + " profile radius", x, 0.005, 12);
			within(name + " profile height", y, 0, h);
			if (y <= previous)
				throw new RangeError(name + " profile heights out of order");
			previous = y;
		}
		if (p.profile[0]![1] !== 0 || previous !== h || p.profile[0]![0] !== r)
			throw new RangeError(name + " profile must match connection faces");
	}
	return { p, r, h };
}
type Sized = ReturnType<typeof check>;
type Placed = Sized &
	Mount & {
		sockets: Record<string, Mount>;
		side: boolean;
		body: Body;
	};
function make(
	{ p, r, h }: Sized,
	detail: Detail,
	seed: number,
	assets: Readonly<Record<string, Body>>,
): Body {
	const k = new Kit(detail);
	if (isSpacecraft(p.of)) return spacecraft(k, p.of, 2 * r, h, seed);
	switch (p.of) {
		case "asset": {
			if (!p.source || !Object.hasOwn(assets, p.source))
				throw new RangeError(p.id + " missing GLB source " + p.source);
			return assets[p.source]!;
		}
		case "stage":
			stage(k, p, r, h, seed);
			break;
		case "ship":
			ship(k, p, r, h, seed);
			break;
		case "winged-orbiter":
			orbiter(k, r, h, seed);
			break;
		case "external-tank":
			tank(k, r, h);
			break;
		case "fairing":
			fairing(k, p, r, h);
			break;
		default:
			head(k, p, r, h, seed);
	}
	return k.body();
}
const rotate = (v: V, yaw: number) => about(up, yaw, v);
function place(item: Sized, body: Body, base?: Placed): Placed {
	const { p, r, h } = item;
	const key = p.at?.[1] ?? "";
	const side =
		!!base &&
		["left", "right", "front", "side"].includes(key) &&
		!base.p.mounts?.[key] &&
		!base.body.mounts?.[key];
	const socket = base?.sockets[key];
	if (base && (!socket || !Object.hasOwn(base.sockets, key)))
		throw new RangeError(p.id + " missing socket " + key + " on " + base.p.id);
	const yaw = (base?.yaw ?? 0) + (socket?.yaw ?? 0) + (p.yaw ?? 0);
	if (!side && p.gap !== undefined)
		throw new RangeError(p.id + " gap requires a side socket");
	let point = base ? add(base.point, rotate(socket!.point, base.yaw)) : origin;
	if (side && base) {
		const gap =
			p.gap ??
			(p.of === "stick"
				? 0
				: Math.min(r, base.r) * (key === "front" ? 0.37 : 0.145));
		point = add(base.point, radial(base.r + r + gap, yaw, socket!.point[1]));
	}
	point = add(point, rotate(p.shift ?? origin, base?.yaw ?? 0));
	const tankScale =
		p.of === "external-tank" ? h / defaults["external-tank"][1] : 0;
	const sockets: Record<string, Mount> =
		p.of === "asset"
			? { ...body.mounts, ...p.mounts }
			: {
					bottom: { point: origin, yaw: 0 },
					top: { point: [0, h, 0], yaw: 0 },
					left: { point: [-r, -5.3 * tankScale, 0], yaw: -pi / 2 },
					right: { point: [r, -5.3 * tankScale, 0], yaw: pi / 2 },
					front: { point: [0, -3.2 * tankScale, r], yaw: 0 },
					side: { point: [0, -5.3 * tankScale, r], yaw: 0 },
					...p.mounts,
				};
	return { ...item, body, sockets, point, yaw, side };
}
function brackets(item: Placed, base: Placed, detail: Detail) {
	const { r, h, point, yaw, p } = item;
	const k = new Kit(detail);
	const dy = point[1] - base.point[1];
	const low = Math.max(0, -dy),
		high = Math.min(h, base.h - dy);
	if (high <= low)
		throw new RangeError(p.id + " has no support span on " + base.p.id);
	const fractions = p.of === "stick" ? [0.25, 0.8] : [0.18, 0.72];
	for (const f of fractions) {
		const y = low + (high - low) * f;
		const start = add(base.point, radial(0.982 * base.r, yaw, y + dy));
		const end = add(point, radial(-0.912 * r, yaw, y));
		const a = rotate(sub(start, point), -yaw),
			b = rotate(sub(end, point), -yaw);
		k.rod("satin", a, b, r * 0.149);
		if (detail) k.rod("dark", add(a, [0, 0.21 * r, 0]), b, 0.072 * r);
	}
	return k.surfaces();
}
/** Visit the actual assembled vertices, including local hinges and off-axis fittings. */
function extent(units: Unit[], visit: (v: V, name: string) => void): Bounds {
	const min: [number, number, number] = [Infinity, Infinity, Infinity],
		max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
	const placed = new Map<string, Mount>();
	for (const u of units) {
		const base = u.parent ? placed.get(u.parent) : undefined;
		if (u.parent && !base)
			throw new RangeError(u.name + " missing parent " + u.parent);
		const m = base
			? {
					point: add(base.point, rotate(u.point, base.yaw)),
					yaw: base.yaw + u.yaw,
				}
			: u;
		placed.set(u.name, m);
		const c = Math.cos(m.yaw),
			s = Math.sin(m.yaw);
		for (const { shape } of u.surfaces) {
			const data = shape.position;
			for (let i = 0; i < data.length; i += 3) {
				const x = data[i]!,
					z = data[i + 2]!;
				const v: V = [
					m.point[0] + x * c + z * s,
					m.point[1] + data[i + 1]!,
					m.point[2] + z * c - x * s,
				];
				for (let j = 0; j < 3; j++) {
					min[j] = Math.min(min[j]!, v[j]!);
					max[j] = Math.max(max[j]!, v[j]!);
				}
				visit(v, u.name);
			}
		}
	}
	return { min, max };
}
function inspect(placed: Map<string, Placed>, units: Unit[], detail: Detail) {
	const visit = fit(placed, detail);
	const owner = new Map<string, Placed>();
	for (const u of units)
		owner.set(u.name, placed.get(u.name) ?? owner.get(u.parent!)!);
	const payloads = new Map<Placed, { min: number[]; max: number[] }>();
	for (const item of placed.values())
		if (
			isSpacecraft(item.p.of) ||
			["probe", "asset", "kick", "capsule"].includes(item.p.of)
		)
			payloads.set(item, {
				min: [Infinity, Infinity, Infinity],
				max: [-Infinity, -Infinity, -Infinity],
			});
	const bounds = extent(units, (v, name) => {
		const item = owner.get(name)!;
		visit(item, v, name === item.p.id + "-supports");
		const box = payloads.get(item);
		if (box && name !== item.p.id + "-supports")
			for (let j = 0; j < 3; j++) {
				box.min[j] = Math.min(box.min[j]!, v[j]!);
				box.max[j] = Math.max(box.max[j]!, v[j]!);
			}
	});
	const boxes = [...payloads];
	for (const [i, [a, x]] of boxes.entries())
		for (const [b, y] of boxes.slice(i + 1)) {
			if (
				x.min.every(
					(lo, j) =>
						Math.max(lo, y.min[j]!) + 1e-7 < Math.min(x.max[j]!, y.max[j]!),
				)
			)
				throw new RangeError(a.p.id + " overlaps " + b.p.id);
		}
	return bounds;
}

export function rocket(values: Values, seed = 0): Rocket {
	seeded(seed);
	const detail = values.detail === undefined ? 1 : values.detail;
	counted("detail", detail, 0, 2);
	const custom = values.preset === "custom";
	const parts = custom ? values.parts : partsOf(values.preset);
	listed("parts", parts, 1, 80);
	const sized = new Map<string, Sized>();
	for (const p of parts) {
		if (!p || typeof p !== "object") throw new RangeError("invalid part");
		if (sized.has(p.id)) throw new RangeError("duplicate part " + p.id);
		sized.set(p.id, check(p));
	}
	const placed = new Map<string, Placed>(),
		active = new Set<string>(),
		cache = new Map<string, Body>();
	function locate(id: string): Placed {
		if (active.has(id)) throw new RangeError("cycle at " + id);
		const found = placed.get(id);
		if (found) return found;
		const item = sized.get(id);
		if (!item) throw new RangeError("missing part " + id);
		active.add(id);
		const base = item.p.at ? locate(item.p.at[0]) : undefined;
		const key = JSON.stringify(item.p, (k, v) =>
			["id", "at", "yaw", "parent", "motion", "shift", "mounts"].includes(k)
				? undefined
				: v,
		);
		const body =
			cache.get(key) ??
			make(item, detail, seed, custom ? (values.assets ?? {}) : {});
		cache.set(key, body);
		const result = place(item, body, base);
		active.delete(id);
		placed.set(id, result);
		return result;
	}
	for (const part of parts) locate(part.id);
	const units: Unit[] = [],
		names = new Set<string>(),
		done = new Set<string>();
	function put(u: Unit) {
		if (names.has(u.name)) throw new RangeError("duplicate node " + u.name);
		names.add(u.name);
		units.push(u);
	}
	function attach(id: string) {
		if (done.has(id)) return;
		if (active.has(id)) throw new RangeError("parent cycle at " + id);
		active.add(id);
		const item = placed.get(id);
		if (!item) throw new RangeError("missing parent " + id);
		const { p, point, yaw, body, side, h } = item;
		const base = p.at ? placed.get(p.at[0])! : undefined;
		const parent =
			p.parent === undefined
				? base && base.p.of !== "external-tank"
					? base.p.id
					: null
				: p.parent;
		if (parent !== null) attach(parent);
		const owner = parent ? placed.get(parent) : undefined;
		const motion =
			p.motion ??
			(side && p.of !== "stick" && p.of !== "winged-orbiter" && p.of !== "asset"
				? { slide: radial(2.4 * item.r, yaw, -0.174 * h), independent: true }
				: (p.of === "stage" || p.of === "ship") && (p.engines || 0) > 0
					? { slide: [0, base ? h * 0.34 : -h * 0.245, 0] as V }
					: undefined);
		put({
			name: id,
			parent,
			mounts: item.sockets,
			surfaces: body.surfaces,
			motion,
			point: owner ? rotate(sub(point, owner.point), -owner.yaw) : point,
			yaw: yaw - (owner?.yaw ?? 0),
		});
		if (side && base) {
			const supports = brackets(item, base, detail);
			if (supports.length)
				put({
					name: id + "-supports",
					parent: id,
					mounts: {},
					surfaces: supports,
					point: origin,
					yaw: 0,
				});
		}
		for (const c of body.children)
			put({
				...c,
				name: id + "-" + c.name,
				parent: c.parent ? id + "-" + c.parent : id,
			});
		active.delete(id);
		done.add(id);
	}
	for (const part of parts) attach(part.id);
	const bounds = inspect(placed, units, detail);
	if (!Number.isFinite(bounds.min[1])) throw new RangeError("empty rocket");
	const lift: V = [0, -bounds.min[1], 0];
	for (const u of units) if (!u.parent) u.point = add(u.point, lift);
	return {
		name: values.preset,
		units,
		detail,
		bounds: { min: add(bounds.min, lift), max: add(bounds.max, lift) },
	};
}
