/** The models that stand in a town, each of them out of its file, as one shape with the stuffs of the houses. */
import { BufferGeometry } from "three";
import type { Land, ModelPut } from "../../algorithms/grounds";
import {
	type Built,
	built,
	frame,
	point,
	way,
} from "../../algorithms/house/pieces";
import { type HouseStuff, stuffs } from "../../algorithms/house/stuffs";
import type { V } from "../../algorithms/vector";
import { loadFrontier } from "../../parts/frontier/load";
import { builtGeometry } from "../../parts/grounds/shape";
import { type PropShape, Stuff } from "../../parts/models/read";
import { grainOf } from "./furnished";

/** What each stuff of a model is out here: what is not among them is painted. */
const outside: Partial<Record<number, HouseStuff>> = {
	[Stuff.metal]: "iron",
	[Stuff.steel]: "iron",
	[Stuff.wood]: "old-wood",
	[Stuff.woodUp]: "old-wood",
	// (An awning's cloth has stripes.)
	[Stuff.cloth]: "plaster",
	[Stuff.stone]: "plaster",
};

/** So far, of 255, the paint has come off what drives on these roads (../../algorithms/house/stuffs.ts). */
const WORN = 12;
function put(
	out: Built,
	{ near }: PropShape,
	{ x, z, turn, up = 0 }: ModelPut,
	land: Land,
	seed: number,
) {
	const f = frame([x, land.at(x, z) + up, z], turn);
	const [position, normal, paint, look] = [
		"position",
		"normal",
		"aPaint",
		"aLook",
	].map((name) => near.getAttribute(name));
	const first = out.position.length / 3;
	for (let i = 0; i < position!.count; i++) {
		const at: V = [position!.getX(i), position!.getY(i), position!.getZ(i)];
		const n: V = [normal!.getX(i), normal!.getY(i), normal!.getZ(i)];
		const kind = Math.floor(look!.getX(i));
		const stuff = outside[kind] ?? "old-paint";
		out.position.push(...point(f, at));
		out.normal.push(...way(f, n));
		out.grain.push(...grainOf(stuff, kind === Stuff.woodUp, at, n));
		const [r, g, b] = [paint!.getX(i), paint!.getY(i), paint!.getZ(i)];
		// (In the open what is painted has faded.)
		const pale = 0.32 * (0.3 * r + 0.59 * g + 0.11 * b);
		out.tint.push(0.68 * r + pale, 0.68 * g + pale, 0.68 * b + pale);
		out.look.push(
			stuffs.indexOf(stuff),
			WORN + (seed % 24),
			Math.round(look!.getY(i) * 255),
		);
	}
	for (const i of near.getIndex()!.array) out.index.push(first + i);
}

/** `shape` has nothing in it until `ready` has fetched them. */
export function modelled(list: readonly ModelPut[], land: Land) {
	const shape = new BufferGeometry();
	return {
		shape,
		async ready() {
			if (!list.length || shape.index) return;
			const shapes = await loadFrontier([
				...new Set(list.map(({ name }) => name)),
			]);
			const out = built();
			for (const [k, it] of list.entries())
				put(out, shapes[it.name]!, it, land, k * 53);
			for (const own of Object.values(shapes))
				for (const one of Object.values(own)) one.dispose();
			const made = builtGeometry([{ shape: out, x: 0, y: 0, z: 0, turn: 0 }]);
			shape.setIndex(made.index);
			for (const [name, attribute] of Object.entries(made.attributes))
				shape.setAttribute(name, attribute);
			shape.computeBoundingSphere();
		},
	};
}
