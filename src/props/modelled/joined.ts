/** What is of one stuff and goes together is drawn as one. */
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Piece } from "./load";

/** What pieces have to have in common for that. What has a picture on it, or is seen through, stays by itself. */
const alike = ({ geometry, map, clear, ...own }: Piece) =>
	map || clear
		? own.part
		: [
				own.stuff,
				own.colour.getHexString(),
				own.metal,
				own.glows,
				own.soft,
				!!geometry.index,
				...Object.entries(geometry.attributes)
					.map(
						([name, { array, itemSize, normalized }]) =>
							`${name}:${array.constructor.name}:${itemSize}:${normalized}`,
					)
					.toSorted(),
			].join(" ");

/** The same pieces, and as few of them as may be. */
export function joined(pieces: readonly Piece[]): Piece[] {
	return [...Map.groupBy(pieces, alike).values()].flatMap((own) => {
		const [first] = own;
		if (own.length === 1 || first!.map || first!.clear) return own;
		return [
			{ ...first!, geometry: mergeGeometries(own.map((it) => it.geometry)) },
		];
	});
}
