import {
	bent,
	block,
	meshOf,
	post,
	rounds,
	solid,
	spun,
	type Flat,
	type Mesh,
	type Solid,
	type V,
} from "../solid";
import { corner, four } from "../solid/pieces";
import { sub, cross } from "../vector";

// Linear RGB throughout, including the GLB.
export type Finish = readonly [
	red: number,
	green: number,
	blue: number,
	metal: number,
	roughness: number,
];
export const paints = {
	patina: [0.768, 0.758, 0.712, 0.08, 0.48],
	dust: [0.565, 0.541, 0.5, 0.09, 0.6],
	smoke: [0.48, 0.455, 0.423, 0.11, 0.64],
	umber: [0.31, 0.293, 0.271, 0.1, 0.68],
	cinder: [0.226, 0.215, 0.203, 0.085, 0.74],
	char: [0.17, 0.16, 0.149, 0.08, 0.76],
	solar: [0.018, 0.032, 0.072, 0.37, 0.245],
	haze: [0.65, 0.63, 0.575, 0.1, 0.57],
	ash: [0.39, 0.366, 0.33, 0.12, 0.69],
	soot: [0.13, 0.12, 0.115, 0.08, 0.81],
	heat: [0.395, 0.363, 0.342, 0.82, 0.38],
	oxide: [0.237, 0.22, 0.247, 0.74, 0.46],
	fired: [0.059, 0.053, 0.048, 0.12, 0.83],
	ivory: [0.82, 0.815, 0.77, 0.07, 0.39],
	white: [0.89, 0.9, 0.89, 0.05, 0.34],
	pearl: [0.62, 0.64, 0.65, 0.3, 0.35],
	steel: [0.52, 0.56, 0.59, 0.83, 0.31],
	satin: [0.44, 0.48, 0.5, 0.79, 0.38],
	bright: [0.71, 0.73, 0.75, 0.85, 0.24],
	dark: [0.065, 0.079, 0.09, 0.67, 0.44],
	tile: [0.023, 0.029, 0.036, 0.16, 0.68],
	black: [0.011, 0.014, 0.018, 0.05, 0.56],
	seam: [0.108, 0.117, 0.131, 0.31, 0.61],
	copper: [0.45, 0.205, 0.08, 0.62, 0.44],
	gold: [0.81, 0.51, 0.14, 0.68, 0.31],
	foil: [0.91, 0.63, 0.22, 0.72, 0.29],
	brass: [0.62, 0.35, 0.065, 0.68, 0.4],
	blanket: [0.68, 0.69, 0.65, 0.11, 0.71],
	carbon: [0.035, 0.042, 0.048, 0.12, 0.63],
	graphite: [0.045, 0.05, 0.055, 0.15, 0.69],
	cell: [0.012, 0.021, 0.045, 0.38, 0.21],
	alloy: [0.46, 0.52, 0.56, 0.83, 0.255],
	foam: [0.69, 0.32, 0.103, 0, 0.88],
	rust: [0.52, 0.176, 0.05, 0, 0.84],
	clay: [0.48, 0.085, 0.047, 0.13, 0.55],
	bamboo: [0.46, 0.245, 0.09, 0, 0.68],
	blue: [0.034, 0.096, 0.216, 0.38, 0.31],
	glass: [0.018, 0.058, 0.1, 0.5, 0.12],
} as const satisfies Record<string, Finish>;
export type Paint = keyof typeof paints;
export type Surface = { paint: string; finish: Finish; shape: Mesh };
export type Movement = {
	slide?: V;
	hinge?: V;
	turn?: number;
	independent?: boolean;
	follow?: boolean;
	// Sleeve of a telescoping brace. Home is the fixed pin in the resting leg frame.
	brace?: { end: V; fraction: number };
};
export type Mount = { point: V; yaw: number };
export type Unit = {
	name: string;
	parent: string | null;
	surfaces: Surface[];
	mounts: Record<string, Mount>;
	motion?: Movement;
	outlet?: V;
} & Mount;
export type Body = {
	surfaces: Surface[];
	children: Unit[];
	mounts?: Record<string, Mount>;
};
export type Detail = 0 | 1 | 2;
export type Profile = readonly Flat[];
export const pi = Math.PI,
	tau = 2 * pi;
export const origin: V = [0, 0, 0];
export const up: V = [0, 1, 0];
export const radial = (r: number, angle: number, y = 0): V => [
	Math.sin(angle) * r,
	y,
	Math.cos(angle) * r,
];
export const circle = (count: number, phase = 0) =>
	Array.from({ length: count }, (_, i) => phase + (tau * i) / count);
export function sample(n: number, fn: (u: number) => Flat) {
	return Array.from({ length: n + 1 }, (_, i) => fn(i / n));
}
export function quad(
	out: Solid,
	a: V,
	b: V,
	c: V,
	d: V,
	normal = cross(sub(b, a), sub(d, a)),
) {
	four(
		out,
		corner(out, a, normal),
		corner(out, b, normal),
		corner(out, c, normal),
		corner(out, d, normal),
	);
}

// A partial turn, with separate normals along sharp folds. Apex fans use one centre.
export function skin(
	out: Solid,
	profile: Profile,
	start: number,
	end: number,
	steps: number,
	inward = false,
	smooth = true,
) {
	const rows = profile.map(([r, y], i) => {
		const [ra, ya] = profile[Math.max(0, i - 1)]!,
			[rb, yb] = profile[Math.min(profile.length - 1, i + 1)]!;
		const f = inward ? -1 : 1;
		if (r === 0) {
			const apex = corner(out, [0, y, 0], [0, Math.sign((ra - rb) * f), 0]);
			return Array<number>(steps + 1).fill(apex);
		}
		return Array.from({ length: steps + 1 }, (_, j) => {
			const angle = start + ((end - start) * j) / steps;
			const dy = smooth ? yb - ya : 1;
			return corner(
				out,
				radial(r, angle, y),
				radial(f * dy, angle, smooth ? f * (ra - rb) : 0),
			);
		});
	});
	for (let i = 1; i < rows.length; i++) {
		const a = rows[i - 1]!,
			b = rows[i]!;
		for (let j = 0; j < steps; j++)
			four(out, a[j]!, a[j + 1]!, b[j + 1]!, b[j]!);
	}
}
export class Kit {
	private readonly groups = new Map<Paint, Solid>();
	readonly children: Unit[] = [];
	readonly sides: number;
	constructor(readonly detail: Detail) {
		this.sides = [16, 32, 64][detail]!;
	}
	get(color: Paint) {
		let out = this.groups.get(color);
		if (!out) {
			out = solid();
			this.groups.set(color, out);
		}
		return out;
	}
	lathe(color: Paint, profile: Profile, n = this.sides) {
		spun(this.get(color), rounds(profile), n);
	}
	can(color: Paint, r: number, y: number, end: number, top = r) {
		this.lathe(color, [
			[0, y],
			[r, y],
			[top, end],
			[0, end],
		]);
	}
	rim(color: Paint, r: number, y: number, height: number, depth = r * 0.012) {
		const inner = r - depth;
		this.lathe(color, [
			[inner, y],
			[r, y],
			[r, y + height],
			[inner, y + height],
			[inner, y],
		]);
	}
	patch(
		color: Paint,
		r: number,
		a: number,
		b: number,
		from: number,
		to: number,
	) {
		skin(
			this.get(color),
			[
				[r, from],
				[r, to],
			],
			a,
			b,
			Math.ceil(((b - a) * this.sides) / tau),
		);
	}
	rod(color: Paint, a: V, b: V, d: number, end = d) {
		post(this.get(color), a, b, [d, end], {
			bevel: 0,
			sides: this.detail === 2 ? 12 : 8,
		});
	}
	box(color: Paint, a: V, b: V, edge = 0) {
		block(this.get(color), a, b, edge);
	}
	transform(to: (point: V) => V) {
		for (const group of this.groups.values()) bent(group, to);
	}
	put(
		name: string,
		surfaces: Surface[],
		point: V = origin,
		yaw = 0,
		motion?: Movement,
		outlet?: V,
		parent: string | null = null,
	) {
		this.children.push({
			name,
			surfaces,
			point,
			yaw,
			motion,
			outlet,
			parent,
			mounts: {},
		});
	}
	surfaces(): Surface[] {
		return Array.from(this.groups, ([paint, value]) => ({
			paint,
			finish: paints[paint],
			shape: meshOf(value),
		}));
	}
	body(): Body {
		return { surfaces: this.surfaces(), children: this.children };
	}
}
