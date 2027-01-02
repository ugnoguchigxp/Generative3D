/** Coordinates are local to the foundation. A receiver owns one level and the footprint of the water. */
import { G } from "../waterfall/flow";
import { fallen, timeFor, HEAVY, LIGHT } from "../waterfall/drop";
import { add, length, mix, scale, sub, type V } from "../vector";

export const tau = 2 * Math.PI;
export const polar = (r: number, y: number, a: number): V => [
	r * Math.sin(a),
	y,
	r * Math.cos(a),
];
export type Edge = "round" | "octagon" | "petal" | "square";
export function radiusAt(shape: Edge, a: number) {
	if (shape === "petal") return 0.94 + 0.06 * Math.cos(8 * a);
	if (shape === "octagon")
		return (
			Math.cos(Math.PI / 8) /
			Math.cos(a - (Math.round((a * 8) / tau) * tau) / 8)
		);
	if (shape === "square")
		return 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
	return 1;
}
export type Receiver = {
	at: V;
	rx: number;
	rz: number;
	shape: Edge;
	hole: number;
	floor?: boolean;
	lake?: boolean;
};
export function room(p: Receiver, [x, , z]: V) {
	const dx = x - p.at[0],
		dz = z - p.at[2],
		a = Math.atan2(dx / p.rx, dz / p.rz);
	const outside =
		(radiusAt(p.shape, a) - Math.hypot(dx / p.rx, dz / p.rz)) *
		Math.min(p.rx, p.rz);
	return p.hole ? Math.min(outside, Math.hypot(dx, dz) - p.hole) : outside;
}
export type Stream = {
	kind: "spill" | "jet" | "plume" | "film";
	from: V;
	to: V;
	into: Receiver;
	width: number; // metres across the stream at the outlet
	side: V; // direction along a weir
	apex: number; // height above the outlet
	seconds: number;
	phase: number;
	rate: number; // cubic metres per second
	path: (t: number) => V; // t is a fraction of the flight
	samples?: number[]; // times at the corners of a solid profile
	speed: number;
};
export type Circuit = { pools: Receiver[]; streams: Stream[] };
export function receive(
	c: Circuit,
	at: V,
	rx: number,
	rz = rx,
	shape: Edge = "round",
	hole = 0,
) {
	const p: Receiver = { at, rx, rz, shape, hole };
	c.pools.push(p);
	return p;
}
function connect(c: Circuit, f: Stream) {
	if (
		Math.abs(f.to[1] - f.into.at[1]) > 1e-5 ||
		room(f.into, f.to) < -1e-5 ||
		!Number.isFinite(f.seconds) ||
		f.seconds <= 0
	)
		throw new RangeError("water misses receiver at " + f.from.join(", "));
	c.streams.push(f);
}
/** The azimuth and target come from the masonry, the apex sets the time of flight. */
export function jet(
	c: Circuit,
	into: Receiver,
	from: V,
	end: V,
	apex: number,
	width: number,
	phase = 0,
	plume = false,
) {
	const y = into.at[1],
		up = Math.sqrt((2 * apex) / G);
	const down = from[1] + apex - y;
	const duration =
		up + (plume ? timeFor(down, LIGHT) : Math.sqrt((2 * down) / G));
	const to: V = [end[0], y, end[2]];
	const flat: V = [to[0] - from[0], 0, to[2] - from[2]];
	const speed = Math.hypot(G * up, length(flat) / duration);
	function path(t: number): V {
		const u = t * duration;
		if (!plume)
			return add([from[0], from[1] + G * u * (up - u * 0.5), from[2]], flat, t);
		const above =
			u < up ? G * u * (up - 0.5 * u) : apex - fallen(u - up, LIGHT).down;
		return add([from[0], from[1] + above, from[2]], flat, t * t);
	}
	connect(c, {
		from,
		to,
		into,
		kind: plume ? "plume" : "jet",
		apex,
		seconds: duration,
		width,
		phase,
		rate: Math.PI * width * width * 0.25 * speed,
		side: [1, 0, 0],
		path,
		speed,
	});
}
/** A weir has no dry banks at the seam of a round bowl. Use the local discharge per metre.
 * As on a waterfall, store elapsed time and account for drag on falling water. */
export function spill(
	c: Circuit,
	into: Receiver,
	from: V,
	angle: number,
	width: number,
	rate: number,
	phase: number,
	maxReach: number,
) {
	const seconds = timeFor(from[1] - into.at[1], HEAVY);
	const q = rate / width;
	const deep = 0.715 * Math.cbrt((q * q) / G);
	const speed = Math.min(q / deep, maxReach / seconds);
	const out = polar(speed * seconds, 0, angle);
	const side = polar(1, 0, angle + Math.PI * 0.5);
	const path = (t: number): V =>
		add([from[0], from[1] - fallen(seconds * t, HEAVY).down, from[2]], out, t);
	const to = path(1);
	for (const s of [-0.5, 0.5])
		if (room(into, add(to, side, width * s)) < 0)
			throw new RangeError("weir is wider than its receiving basin");
	connect(c, {
		from,
		to,
		into,
		width,
		rate,
		phase,
		seconds,
		kind: "spill",
		side,
		path,
		apex: 0,
		speed,
	});
}
/** A veneer of water clinging to the vase profile. */
export function cling(
	c: Circuit,
	into: Receiver,
	profile: readonly (readonly [number, number])[],
	a: number,
	width: number,
	rate: number,
) {
	const points = profile.map(([r, y]) => polar(r, y, a));
	const distances = [0];
	for (let i = 1; i < points.length; i++)
		distances.push(distances[i - 1]! + length(sub(points[i]!, points[i - 1]!)));
	const total = distances.at(-1)!;
	function path(t: number) {
		const s = total * t;
		let k = 1;
		while (k < points.length - 1 && distances[k]! < s) k++;
		const h = (s - distances[k - 1]!) / (distances[k]! - distances[k - 1]!);
		return add(scale(points[k - 1]!, 1 - h), points[k]!, h);
	}
	connect(c, {
		from: path(0),
		to: path(1),
		samples: distances.map((d) => d / total),
		into,
		width,
		rate,
		phase: a / tau,
		seconds: total / 0.69,
		kind: "film",
		side: polar(1, 0, a + Math.PI / 2),
		path,
		apex: 0,
		speed: 0.69,
	});
}
export function pointOn(p: Receiver, a: number, t = 1): V {
	const r = t * radiusAt(p.shape, a);
	return add(p.at, [r * p.rx * Math.sin(a), 0, r * p.rz * Math.cos(a)]);
}
export function flowWidth(flow: Stream, t: number) {
	switch (flow.kind) {
		case "plume":
			return flow.width * mix(1, 4, t * t);
		case "jet":
			return (
				flow.width *
				Math.sqrt(
					flow.speed /
						Math.max(
							0.25,
							length(
								sub(
									flow.path(Math.min(1, t + 0.001)),
									flow.path(Math.max(0, t - 0.001)),
								),
							) /
								(flow.seconds * (t === 0 || t === 1 ? 0.001 : 0.002)),
						),
				)
			);
		case "spill":
			return flow.width * (1 - 0.1 * t);
		case "film":
			return flow.width;
	}
}
