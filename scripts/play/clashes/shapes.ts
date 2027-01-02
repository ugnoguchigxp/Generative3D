/**
 * What there is to be seen of whoever and whatever is on a stage, and of the room round them, as heaps of triangles (./geometry.ts):
 * read from what is drawn, in a page or without one (./unseen.ts).
 */
import {
	BackSide,
	type BufferAttribute,
	DetachedBindMode,
	type Material,
	Matrix4,
	type Mesh,
	type MeshLambertMaterial,
	type Object3D,
	type SkinnedMesh,
} from "three";
import { landOf, planned } from "../../../src/algorithms/grounds";
import { house } from "../../../src/algorithms/house";
import {
	board,
	built,
	type Frame,
	frame,
	type Of,
	point,
} from "../../../src/algorithms/house/pieces";
import { mended } from "../../../src/algorithms/values";
import type { V } from "../../../src/algorithms/vector";
import {
	madeOf,
	type Scene,
	type StagePlan,
	type Work,
} from "../../../src/play";
import { furnish as furnishOn } from "../../../src/stages/grounds/furnished";
import {
	presets,
	type PresetName,
	sceneryOf,
} from "../../../src/stages/grounds/presets";
import { buildRoom, planRoom, roomAsked } from "../../../src/rooms";
import { rugValues } from "../../../src/stages/rooms/floors";
import { furnish } from "../../../src/stages/rooms/furnish";
import { roomFor } from "../../../src/stages/rooms/plan";
import { platforms } from "../../../src/stages/rooms/set/platforms";
import { type Heap, heapOf } from "./geometry";

/** Whether light goes through it as through nothing: flames, smoke, grains of air, what is only the line round a shape. */
function solid(mesh: Mesh, lined: ReadonlySet<unknown>) {
	const material = [mesh.material].flat()[0] as Material & {
		color?: MeshLambertMaterial["color"];
		map?: unknown;
	};
	if (material.side === BackSide || !material.visible) return false;
	const { color, map } = material;
	if (color && Math.max(color.r, color.g, color.b) > 1.02) return false;
	return (
		"isSkinnedMesh" in mesh ||
		!!map ||
		material.side !== 0 ||
		lined.has(mesh.geometry)
	);
}

/** All the triangles that there are to be seen of somebody or something, where they are on the stage. */
export function shapeOf(object: Object3D): Heap {
	const meshes: Mesh[] = [];
	const lined = new Set<unknown>();
	object.traverseVisible((it) => {
		if (!("isMesh" in it)) return;
		const mesh = it as Mesh;
		if (([mesh.material].flat()[0] as Material).side === BackSide)
			lined.add(mesh.geometry);
		meshes.push(mesh);
	});
	const done = new Set<string>();
	const names = new Map<unknown, number>();
	const own = meshes.filter((mesh) => {
		if (!solid(mesh, lined)) return false;
		// (The same corners may be there twice: as skin, and as the line round it.)
		const { position } = mesh.geometry.attributes;
		if (!names.has(position)) names.set(position, names.size);
		const key = `${names.get(position)} ${mesh.geometry.index?.count} ${"isSkinnedMesh" in mesh ? "" : mesh.uuid}`;
		return done.size !== done.add(key).size;
	});
	const total = own.reduce(
		(sum, { geometry: { index, attributes } }) =>
			sum + (index?.count ?? attributes.position!.count),
		0,
	);
	const corners = new Float32Array(total * 3);
	let to = 0;
	const matrix = new Matrix4();
	for (const mesh of own) {
		const { geometry } = mesh;
		const position = geometry.attributes.position as BufferAttribute;
		const placed = new Float32Array(position.count * 3);
		const e = mesh.matrixWorld.elements;
		if ("isSkinnedMesh" in mesh) {
			const { skeleton, bindMatrix, bindMatrixInverse, bindMode } =
				mesh as SkinnedMesh;
			// (The bones of a crowd are where it is itself, and not where that stands on the stage.)
			const stands =
				bindMode === DetachedBindMode
					? new Matrix4().multiplyMatrices(mesh.matrixWorld, bindMatrixInverse)
					: undefined;
			const { skinIndex, skinWeight } = geometry.attributes;
			const all = skeleton.bones.map((bone, i) => {
				matrix
					.multiplyMatrices(bone.matrixWorld, skeleton.boneInverses[i]!)
					.multiply(bindMatrix);
				if (stands) matrix.premultiply(stands);
				return matrix.elements.slice();
			});
			for (let i = 0; i < position.count; i++) {
				const [x, y, z] = [
					position.getX(i),
					position.getY(i),
					position.getZ(i),
				];
				let [a, b, c] = [0, 0, 0];
				for (let k = 0; k < 4; k++) {
					const much = skinWeight!.getComponent(i, k);
					if (!much) continue;
					const m = all[skinIndex!.getComponent(i, k)]!;
					a += much * (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!);
					b += much * (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!);
					c += much * (m[2]! * x + m[6]! * y + m[10]! * z + m[14]!);
				}
				placed[i * 3] = a;
				placed[i * 3 + 1] = b;
				placed[i * 3 + 2] = c;
			}
		} else
			for (let i = 0; i < position.count; i++) {
				const [x, y, z] = [
					position.getX(i),
					position.getY(i),
					position.getZ(i),
				];
				placed[i * 3] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!;
				placed[i * 3 + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!;
				placed[i * 3 + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!;
			}
		const { index } = geometry;
		const count = index?.count ?? position.count;
		for (let i = 0; i < count; i++) {
			const from = (index ? index.getX(i) : i) * 3;
			corners[to++] = placed[from]!;
			corners[to++] = placed[from + 1]!;
			corners[to++] = placed[from + 2]!;
		}
	}
	return heapOf(corners);
}

type Asked = Readonly<Record<string, number | string>>;
function furnished(
	{ planned, placed }: ReturnType<typeof roomFor>,
	values: Asked,
) {
	const { pieces } = furnish(planned, placed, mended(rugValues, values));
	return { planned, pieces };
}
function withPlatforms({ values, levels }: NonNullable<StagePlan["made"]>) {
	const planned = planRoom(roomAsked(values));
	return { planned, pieces: platforms(planned, levels).pieces };
}
/** Metres from the middle of a square within which somebody may come near to what stands there. */
const ROUND = 16;
/** And from the middle of a house to its walls. */
const HOUSE = 8;
/** A trunk: how thick it is from its middle, and up to where nobody walks under it. */
const TRUNK = { round: 0.12, high: 2.2 } as const;
const BARK: Of = { stuff: "timber", tint: [0.3, 0.3, 0.3] };
type Shape = Readonly<Record<"position" | "index", ArrayLike<number>>>;
/** What stands on a square, and the houses and the trunks round it, by their names. What goes along the ground, such as its steps, is not among them. */
function squareOf(
	like: PresetName,
	values: Readonly<Record<string, unknown>>,
): Map<string, Heap> {
	const { layout, look } = presets[like];
	const plan = planned(layout, sceneryOf(like, values), look);
	const land = landOf(plan);
	const all = new Map<string, number[]>();
	const near = ({ x, z }: { x: number; z: number }, more = 0) =>
		Math.hypot(x, z) < ROUND + more;
	const take = (name: string, { position, index }: Shape, at?: Frame) => {
		const own = all.get(name) ?? [];
		all.set(name, own);
		for (let k = 0; k < index.length; k++) {
			const i = index[k]!;
			const it: V = [
				position[i * 3]!,
				position[i * 3 + 1]!,
				position[i * 3 + 2]!,
			];
			own.push(...(at ? point(at, it) : it));
		}
	};
	for (const it of plan.things.filter((it) => near(it))) {
		const { name, asked, x, z, turn, seed, up } = it;
		const shape = built();
		furnishOn(
			shape,
			frame([x, up ?? land.at(x, z), z], turn),
			name,
			asked,
			seed,
		);
		take(name, shape);
	}
	for (const { x, z, turn, asked, seed } of plan.houses.filter((it) =>
		near(it, HOUSE),
	))
		take("house", house(asked, seed).shape, frame([x, land.at(x, z), z], turn));
	for (const { x, z } of plan.trees.filter((it) => near(it))) {
		const trunk = built();
		const { round, high } = TRUNK;
		const low: V = [-round, 0, -round];
		board(trunk, frame([x, land.at(x, z), z]), low, [round, high, round], BARK);
		take("tree", trunk);
	}
	return new Map(
		[...all].map(([name, own]) => [
			`room:${name}`,
			heapOf(new Float32Array(own)),
		]),
	);
}
/** What stands in a room and round it, or on a square, by its names; nobody goes through its floor who walks on it. */
export function roomOf(
	work: Work,
	stage: string,
	{ made }: Pick<StagePlan, "made">,
): Map<string, Heap> {
	const { like, values = {} } = madeOf(work, stage);
	if (Object.hasOwn(presets, like)) return squareOf(like as PresetName, values);
	const parts = new Map<string, number[][]>();
	if (like !== "room") return new Map();
	const { planned, pieces } = made
		? withPlatforms(made)
		: furnished(roomFor(values), values);
	for (const { name, role, shape, near } of [
		...buildRoom(planned).pieces,
		...pieces,
	]) {
		// (What is `unseen` only throws a shadow: the lens looks through it into the room.)
		if (near || role === "unseen") continue;
		if (/^(floor|ceiling|rug|skirting|platform)/.test(name)) continue;
		const own = name.split("-")[0]!;
		const all = parts.get(own) ?? [];
		parts.set(own, all);
		const { position, index } = shape;
		all.push(
			Array.from(index).flatMap((i) => [
				position[i * 3]!,
				position[i * 3 + 1]!,
				position[i * 3 + 2]!,
			]),
		);
	}
	return new Map(
		[...parts].map(([name, all]) => [
			`room:${name}`,
			heapOf(new Float32Array(all.flat())),
		]),
	);
}

/** Whoever sits there, and has come down on it. */
export function seatedOn({ people }: Scene, who: string, what: string) {
	const sits = people.get(who)?.sits;
	return sits?.on === what && sits.how === 1 && !sits.rises ? sits : undefined;
}
/** Whether these two are meant to touch: what is held, worn, sat on or lies in the other. */
export function belong({ people, things }: Scene, one: string, other: string) {
	const [who, what] = people.has(one) ? [one, other] : [other, one];
	const own = things.get(what);
	if (own && ("by" in own || "worn" in own || "kept" in own))
		return [own.by, own.worn].includes(who) || !own.by;
	if (people.has(who) && own) {
		const { sits, use } = people.get(who)!;
		return JSON.stringify([sits, use] as unknown).includes(`"${what}"`);
	}
	const [a, b] = [things.get(one), things.get(other)];
	return (
		(!!a && "in" in a && a.in === other) || (!!b && "in" in b && b.in === one)
	);
}
