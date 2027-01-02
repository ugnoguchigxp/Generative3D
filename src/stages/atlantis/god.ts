/** Poseidon in the niche of his temple: the statue that the Greek town has too (../../parts/greek-town), in the island's metal. */
import type { BufferGeometry } from "three";
import { built, type Built, type Of } from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import type { V } from "../../algorithms/vector";
import { fetchProps } from "../../parts/models/read";

const file = {
	poseidon: new URL(
		"../../parts/greek-town/assets/poseidon.glb?no-inline",
		import.meta.url,
	),
};
/** How tall he stands, to the crown of his head or the point of what he holds. */
const TALL = 5.9;

function castIn(geometry: BufferGeometry, at: V, of: Of): Built {
	geometry.computeBoundingBox();
	const { min, max } = geometry.boundingBox!;
	const by = TALL / (max.y - min.y);
	const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
	const out = built();
	const [position, normal] = [
		geometry.getAttribute("position"),
		geometry.getAttribute("normal"),
	];
	for (let i = 0; i < position.count; i++) {
		const [x, y, z] = [
			(position.getX(i) - cx) * by,
			(position.getY(i) - min.y) * by,
			(position.getZ(i) - cz) * by,
		];
		out.position.push(at[0] + x, at[1] + y, at[2] + z);
		out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
		out.grain.push(x + z, y);
		out.tint.push(...of.tint);
		out.look.push(stuffs.indexOf(of.stuff), of.seed ?? 0, 255);
	}
	const index = geometry.getIndex()!;
	for (let i = 0; i < index.count; i++) out.index.push(index.getX(i));
	return out;
}
/** He as he stands there; fetched. */
export async function god(at: V, of: Of): Promise<Built> {
	const { poseidon } = await fetchProps(file);
	const own = castIn(poseidon.near, at, of);
	for (const it of Object.values(poseidon)) it.dispose();
	return own;
}
