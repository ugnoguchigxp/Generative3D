/**
 * The things that stand in a hall, as shapes of the same kind as the hall's own: a chair or a goal is made once, from what
 * everybody shares (../../things), and stands in all of its places. Whoever knows the things makes them: a part does not.
 */
import type { Many, Stood } from "../../algorithms/gym";
import type { Mesh } from "../../algorithms/mesh";
import { stuffs as kinds, type Stuff } from "../../algorithms/venue/writer";
import { stuffOf, type StuffName } from "../household/kinds";
import { afar } from "./afar";

/** What a thing is made of: a shape for each of its stuffs. */
export type Parts = readonly { stuff: StuffName; shape: Mesh }[];

const woody = new Set(["wood", "woodUp", "woodIn", "woodEnd"]);
/** Which of the hall's few stuffs is most like one of the things' many. */
function likeOf(name: StuffName): Stuff {
	const { lit, hides, look, metal, rough } = stuffOf(name);
	if (lit) return "glow";
	if (look === "net" || (hides ?? 1) < 0.7) return "net";
	if (metal) return "metal";
	if (look && woody.has(look)) return "wood";
	return rough > 0.9 ? "cloth" : "plaster";
}
/** All of a thing as one shape, each corner with the colour of its stuff. */
export function oneOf(parts: Parts): Mesh {
	const corners = parts.reduce((n, it) => n + it.shape.position.length / 3, 0);
	const faces = parts.reduce((n, it) => n + it.shape.index.length, 0);
	const position = new Float32Array(corners * 3);
	const normal = new Float32Array(corners * 3);
	const tint = new Float32Array(corners * 3);
	const stuff = new Float32Array(corners);
	const index = new Uint32Array(faces);
	let [at, k] = [0, 0];
	for (const { stuff: name, shape } of parts) {
		const many = shape.position.length / 3;
		position.set(shape.position, at * 3);
		normal.set(shape.normal, at * 3);
		const colour = stuffOf(name).colour.map((v) => v / 255);
		for (let i = 0; i < many; i++) tint.set(colour, (at + i) * 3);
		stuff.fill(kinds.indexOf(likeOf(name)), at, at + many);
		for (const i of shape.index) index[k++] = i + at;
		at += many;
	}
	return {
		position,
		normal,
		index,
		extra: { tint: { size: 3, data: tint }, stuff: { size: 1, data: stuff } },
	};
}
/**
 * So many triangles are drawn for all of a thing that there are in one hall, whatever the distance: with fewer, each is the
 * same from everywhere. With more, those far off are plainer (./afar.ts), and the more of them there are, the plainer.
 */
const [FEW, ALL] = [4000, 9000] as const;
/** Each of them in all of its places. None ever vanishes, however far off it is. */
export function standing(
	stood: readonly Stood[],
	make: (thing: string, values: Stood["values"]) => Parts,
): Many[] {
	return stood.map(({ thing, values, layer, at, wall }) => {
		const shape = oneOf(make(thing, values));
		const many = at.length / 4;
		const left = Math.min(900, Math.max(90, ALL / many));
		const faces = shape.index.length / 3;
		return {
			name: thing,
			layer,
			shape,
			...(faces * many > FEW && faces > left * 1.7 && afar(shape, left)),
			at: new Float32Array(at),
			...(wall && { front: true as const }),
		};
	});
}
