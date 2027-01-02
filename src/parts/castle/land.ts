/** The land round a castle as meshes: what is trodden, where stones are laid, how the road runs, and where the woods are. */
import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	DataTexture,
	DataUtils,
	HalfFloatType,
	LinearFilter,
	Mesh,
	RedFormat,
	ShaderMaterial,
	Vector2,
	Vector3,
	type IUniform,
} from "three";
import type { Castle } from "../../algorithms/castle";
import {
	gap,
	HALF,
	isInside,
	N,
	offRim,
	type P,
	STEP,
} from "../../algorithms/castle/ground";
import { FAR, type Tree, wooded } from "../../algorithms/castle/woods";
import { smooth } from "../../algorithms/vector";
import { landFragment, landVertex } from "./land-glsl";

/** How far the land goes on: past that it is one with the sky's edge. */
const [MIDDLE, OUT] = [420, 3600] as const;
/** A road's own half breadth. */
const ROAD = 2.1;

type Soil = {
	/** How trodden, how far stones are laid there, and whether it is a yard. */
	trodden: number;
	laid: number;
	yard: number;
	/** Metres along the road, and from its middle to the right. */
	way: P;
};
/** What lies on the ground at a place near the castle. */
export function soilOf(c: Castle) {
	const { state, age } = c.values;
	const cell = 6;
	const cellOf = (x: number, z: number) =>
		Math.floor(x / cell) * 4096 + Math.floor(z / cell);
	type Piece = { a: P; b: P; from: number; long: number };
	const cells = new Map<number, Set<Piece>>();
	let gone = 0;
	for (const [i, a] of c.route.entries()) {
		const b = c.route[i + 1];
		if (!b) break;
		const long = gap(a, b);
		if (!long) continue;
		const piece = { a, b, from: gone, long };
		gone += long;
		for (let d = 0; d <= long + cell; d += cell) {
			const t = Math.min(1, d / long);
			const key = cellOf(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
			const own = cells.get(key);
			if (own) own.add(piece);
			else cells.set(key, new Set([piece]));
		}
	}
	const wards = c.wards.map(({ rim, age: own, role }) => ({
		rim,
		laid: own === "timber" ? 0 : role === "outer" ? 0.55 : 1,
		much:
			own === "timber"
				? 0.8
				: role === "outer"
					? 0.66
					: role === "ring"
						? 0.55
						: 1,
	}));
	// Grass comes back where nobody goes any more.
	const kept = state === "ruin" ? 0.44 : state === "old" ? 0.8 : 1;
	/** The road is paved from so far before the gate; a timber castle's is earth. */
	const paved = age === "timber" ? 0 : 1;
	const gate = c.gates.find((g) => g.role === "world") ?? c.gates[0]!;
	return ([x, z]: P): Soil => {
		let near = 99;
		let way: P = [0, 9];
		for (let i = -cell; i <= cell; i += cell)
			for (let j = -cell; j <= cell; j += cell)
				for (const { a, b, from, long } of cells.get(cellOf(x + i, z + j)) ??
					[]) {
					const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
					const [dx, dz] = [x - a[0], z - a[1]];
					const on = Math.min(long, Math.max(0, dx * ux + dz * uz));
					const off = Math.hypot(dx - ux * on, dz - uz * on);
					if (off >= near) continue;
					near = off;
					way = [from + on, Math.sign(uz * -dx + ux * dz) * off];
				}
		const road = smooth(ROAD + 1.1, ROAD - 0.6, near);
		for (const { rim, much, laid } of wards)
			if (isInside(rim, [x, z]))
				return {
					trodden: Math.max(
						road,
						kept * much * smooth(-1, 3, offRim(rim, [x, z])),
					),
					laid: laid * (state === "ruin" ? 0.7 : 1),
					yard: 1,
					way,
				};
		if (c.barbican && isInside(c.barbican.rim, [x, z]))
			return { trodden: 0.85, laid: 0.7 * paved, yard: 1, way };
		return {
			trodden: road,
			laid: paved * smooth(75, 45, gap([x, z], gate.at)),
			yard: 0,
			way,
		};
	};
}

/**
 * Squares of ground, `many` to a side, so far out. `hole`: what is left to finer ones; under their edge it goes on a
 * little, lower down, so that no gap shows.
 */
function squares(
	c: Castle,
	many: number,
	half: number,
	soil?: (p: P) => Soil,
	hole = 0,
	shaded?: Float32Array,
) {
	const step = (2 * half) / many;
	const side = many + 1;
	const position = new Float32Array(side * side * 3);
	const normal = new Float32Array(side * side * 3);
	const ground = new Float32Array(side * side * 4);
	const way = new Float32Array(side * side * 2);
	const e = Math.min(step, 2) / 2;
	for (let j = 0; j < side; j++)
		for (let i = 0; i < side; i++) {
			const k = j * side + i;
			const [x, z] = [i * step - half, j * step - half];
			const out = Math.max(Math.abs(x), Math.abs(z));
			position.set([x, c.ground(x, z) - (out < hole - 0.1 ? 3 : 0), z], k * 3);
			const [a, b] = [
				(c.ground(x - e, z) - c.ground(x + e, z)) / (2 * e),
				(c.ground(x, z - e) - c.ground(x, z + e)) / (2 * e),
			];
			const l = Math.hypot(a, 1, b);
			normal.set([a / l, 1 / l, b / l], k * 3);
			if (soil && out < HALF) {
				const own = soil([x, z]);
				ground.set([own.trodden, own.laid, shaded?.[k] ?? 0, own.yard], k * 4);
				way.set(own.way, k * 2);
			} else {
				ground[k * 4 + 2] = soil ? (shaded?.[k] ?? 0) : wooded(c, x, z);
				way[k * 2 + 1] = 9;
			}
		}
	const index: number[] = [];
	for (let j = 0; j < many; j++)
		for (let i = 0; i < many; i++) {
			const [x, z] = [(i + 0.5) * step - half, (j + 0.5) * step - half];
			if (Math.max(Math.abs(x), Math.abs(z)) < hole - step) continue;
			const k = j * side + i;
			// (Cut along the way that bends less: so a wall's foot is no row of teeth.)
			const y = (n: number) => position[n * 3 + 1]!;
			if (Math.abs(y(k) - y(k + side + 1)) < Math.abs(y(k + 1) - y(k + side)))
				index.push(k, k + side + 1, k + 1, k, k + side, k + side + 1);
			else index.push(k, k + side, k + 1, k + 1, k + side, k + side + 1);
		}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(position, 3));
	geometry.setAttribute("normal", new BufferAttribute(normal, 3));
	geometry.setAttribute("aSoil", new BufferAttribute(ground, 4));
	geometry.setAttribute("aWay", new BufferAttribute(way, 2));
	geometry.setIndex(index);
	return geometry;
}

type Rgb = readonly [number, number, number];
type Tints = { field: Rgb; rock: Rgb; stone: Rgb; earth: Rgb; dry: number };
/** `dry`: how much further towards straw the grass is than in the lands that the meadow is from. */
const regions: Record<Castle["values"]["region"], Tints> = {
	wales: {
		field: [0.96, 0.98, 0.98],
		rock: [0.8, 0.82, 0.83],
		stone: [0.43, 0.425, 0.405],
		earth: [0.37, 0.335, 0.28],
		dry: 0,
	},
	loire: {
		field: [1.05, 1.01, 0.96],
		rock: [1.06, 1.02, 0.94],
		stone: [0.53, 0.505, 0.45],
		earth: [0.47, 0.425, 0.35],
		dry: 0.08,
	},
	castile: {
		field: [1.12, 0.98, 0.85],
		rock: [1.03, 0.9, 0.74],
		stone: [0.51, 0.45, 0.365],
		earth: [0.51, 0.43, 0.33],
		dry: 0.55,
	},
	bavaria: {
		field: [0.95, 1, 0.94],
		rock: [0.95, 0.95, 0.94],
		stone: [0.475, 0.465, 0.435],
		earth: [0.41, 0.37, 0.305],
		dry: 0,
	},
	baltic: {
		field: [1, 1, 0.94],
		rock: [0.85, 0.84, 0.81],
		stone: [0.45, 0.43, 0.4],
		earth: [0.43, 0.375, 0.3],
		dry: 0.1,
	},
	levant: {
		field: [1.14, 0.98, 0.82],
		rock: [1.08, 0.97, 0.81],
		stone: [0.55, 0.49, 0.4],
		earth: [0.54, 0.46, 0.355],
		dry: 0.65,
	},
};

/** The materials of the land: made once, whichever castle stands on it. */
export function createLand(shared: Record<string, IUniform>) {
	const own = {
		uField: { value: new Vector3() },
		uRockTint: { value: new Vector3() },
		uStone: { value: new Vector3() },
		uEarth: { value: new Vector3() },
		uYard: { value: new Vector2(1, 0) },
		uSetts: { value: 1 },
		uBareAt: { value: 0.2 },
		uWoods: { value: new Vector2(FAR, 0.5) },
	};
	const [near, far] = [true, false].map(
		(close) =>
			new ShaderMaterial({
				uniforms: { ...shared, ...own },
				vertexShader: landVertex,
				fragmentShader: landFragment(close),
			}),
	) as [ShaderMaterial, ShaderMaterial];
	// (A bank that turns away from the sun would else throw a shadow on itself in dots.)
	const cast = new ShaderMaterial({
		vertexShader:
			"void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
		fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
		side: BackSide,
		polygonOffset: true,
		polygonOffsetFactor: 3,
		polygonOffsetUnits: 4,
	});
	const heights = new DataTexture(
		new Uint16Array(N * N),
		N,
		N,
		RedFormat,
		HalfFloatType,
	);
	heights.minFilter = heights.magFilter = LinearFilter;
	shared.uHeights!.value = heights;
	return {
		tint: own.uRockTint,
		/** How dry the grass of a region is, 0 to 1. */
		dryness: (c: Castle) => regions[c.values.region].dry,
		/** The land of one castle; `trees`: those whose leaves lie under them. */
		of(c: Castle, trees: readonly Tree[]) {
			const { region, age } = c.values;
			const tints = regions[region];
			own.uField.value.set(...tints.field);
			own.uRockTint.value.set(...tints.rock);
			own.uStone.value.set(...tints.stone);
			own.uEarth.value.set(...tints.earth);
			// (Banks thrown up of earth are steep, and yet no rock.)
			own.uBareAt.value = age === "timber" ? 0.42 : 0.34;
			own.uSetts.value = age === "palace" || age === "romantic" ? 1.25 : 2;
			own.uWoods.value.y = {
				wales: 0.2,
				loire: 0.12,
				castile: 0.55,
				bavaria: 0.78,
				baltic: 0.62,
				levant: 0.6,
			}[region];
			// The yards are laid along the longest wall of the innermost ward.
			const { rim } = c.wards[0]!;
			const [a, b] = rim
				.map((p, i): [P, P] => [p, rim[(i + 1) % rim.length]!])
				.reduce((most, wall) => (gap(...wall) > gap(...most) ? wall : most));
			own.uYard.value.set(b[0] - a[0], b[1] - a[1]).normalize();
			const shaded = new Float32Array(N * N);
			for (const { at, high } of trees) {
				const reach = Math.max(2.4, high * 0.32);
				const [i, j] = [(at[0] + HALF) / STEP, (at[2] + HALF) / STEP];
				const many = Math.ceil(reach / STEP);
				for (let v = Math.floor(j) - many; v <= j + many + 1; v++)
					for (let u = Math.floor(i) - many; u <= i + many + 1; u++) {
						if (u < 0 || v < 0 || u >= N || v >= N) continue;
						const off = Math.hypot(u - i, v - j) * STEP;
						const k = v * N + u;
						shaded[k] = Math.max(shaded[k]!, 1 - off / reach);
					}
			}
			const ground = [
				squares(c, N - 1, HALF, soilOf(c), 0, shaded),
				squares(c, 112, MIDDLE, undefined, HALF),
				squares(c, 120, OUT, undefined, MIDDLE - 7.5),
			] as const;
			const at = ground[0].getAttribute("position");
			const soil = ground[0].getAttribute("aSoil");
			const way = ground[0].getAttribute("aWay");
			const low = heights.image.data as unknown as Uint16Array;
			for (let k = 0; k < N * N; k++)
				low[k] = DataUtils.toHalfFloat(at.getY(k));
			heights.needsUpdate = true;
			(shared.uLand!.value as Vector3).set(HALF, STEP, c.water);
			const meshes = ground.map(
				(geometry, i) => new Mesh(geometry, i ? far : near),
			);
			return {
				meshes,
				caster: new Mesh(ground[0], cast),
				/** For the grass: how high the ground is there, metres from the road, how shaded, and whether grass grows. */
				under(x: number, z: number, into: number[]) {
					const [i, j] = [(x + HALF) / STEP, (z + HALF) / STEP];
					if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) {
						into.splice(0, 4, c.ground(x, z), 9, 0, 0);
						return true;
					}
					const [u, v] = [i | 0, j | 0];
					const [s, t] = [i - u, j - v];
					const k = v * N + u;
					const corners = [
						[k, (1 - s) * (1 - t)],
						[k + 1, s * (1 - t)],
						[k + N, (1 - s) * t],
						[k + N + 1, s * t],
					] as const;
					const sum = (of: (k: number) => number) =>
						corners.reduce((all, [q, share]) => all + of(q) * share, 0);
					const y = sum((q) => at.getY(q));
					const steep = Math.hypot(
						at.getY(k + 1) - at.getY(k),
						at.getY(k + N) - at.getY(k),
					);
					const trodden = sum((q) => soil.getX(q));
					const grows =
						trodden < 0.3 && steep < STEP * 0.62 && y > c.water + 0.35;
					into[0] = y;
					into[1] = Math.max(2.2, Math.abs(sum((q) => way.getY(q))));
					into[2] = sum((q) => soil.getZ(q));
					into[3] = Number(grows);
					return true;
				},
				dispose() {
					for (const geometry of ground) geometry.dispose();
				},
			};
		},
		dispose() {
			near.dispose();
			far.dispose();
			cast.dispose();
			heights.dispose();
		},
	};
}
