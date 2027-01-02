/** Has the files of some shapes fetched, and puts each where it stands in what is made of them (./pieces.ts). */
import type { Mesh } from "../algorithms/mesh";
import type { V } from "../algorithms/vector";
import { stuffNames, type StuffName } from "../parts/household/kinds";
import { fetchThings } from "../parts/household/read";
import { plainer, vesselsOf } from "../parts/household/vessels";
import { fetchProps } from "../parts/models/read";
import {
	householdPieces,
	type Piece,
	placing,
	stockPieces,
	vesselPieces,
} from "./pieces";

/** `painted`: three numbers a corner, as a page writes colours, if it has its own. */
export type Coloured = {
	stuff: StuffName;
	shape: Mesh;
	painted?: Float32Array;
};

const vessels = vesselsOf(
	Object.fromEntries(
		Object.entries(vesselPieces).map(([name, make]) => [
			name,
			() => plainer(make()),
		]),
	) as typeof vesselPieces,
);
export async function shapesOf(name: string): Promise<Coloured[]> {
	if (name in stockPieces) {
		const url = stockPieces[name as keyof typeof stockPieces];
		const { [name]: model } = await fetchProps({ [name]: url });
		const { mid } = model!;
		const { position, normal, aPaint } = mid.attributes;
		const painted = new Float32Array(position!.count * 3);
		for (let i = 0; i < position!.count; i++)
			for (let k = 0; k < 3; k++)
				painted[i * 3 + k] = aPaint!.getComponent(i, k);
		return [
			{
				stuff: "oak",
				painted,
				shape: {
					position: new Float32Array(position!.array),
					normal: new Float32Array(normal!.array),
					index: new Uint32Array(mid.index!.array),
					extra: {},
				},
			},
		];
	}
	const from = { ...householdPieces, ...vessels }[
		name as keyof typeof householdPieces
	];
	const { [name]: thing } = await fetchThings({ [name]: from });
	return thing!.parts.map(({ stuff, position, normal, index }) => ({
		stuff: stuffNames[stuff]!,
		shape: {
			position: new Float32Array(position),
			normal: new Float32Array(normal),
			index: new Uint32Array(index),
			extra: {},
		},
	}));
}

/** All of them as they stand, those of a file that is there more than once from that one. */
export async function gatheredFrom(
	pieces: readonly Piece[],
): Promise<Coloured[]> {
	const read = new Map<string, Promise<Coloured[]>>();
	const own = ({ of }: Piece): Promise<readonly Coloured[]> => {
		if (typeof of !== "string") return Promise.resolve(of.parts);
		let known = read.get(of);
		if (!known) read.set(of, (known = shapesOf(of)));
		return known;
	};
	const all = await Promise.all(
		pieces.map(async (piece) => {
			const to = placing(piece);
			const moved = (from: ArrayLike<number>, by: (it: V) => V) => {
				const out = new Float32Array(from.length);
				for (let i = 0; i < from.length; i += 3)
					out.set(by([from[i]!, from[i + 1]!, from[i + 2]!]), i);
				return out;
			};
			return (await own(piece)).map(({ stuff, shape, painted }) => ({
				stuff: piece.as?.[stuff] ?? stuff,
				...(painted && { painted }),
				shape: {
					...shape,
					position: moved(shape.position, to.at),
					normal: moved(shape.normal, to.way),
				},
			}));
		}),
	);
	return all.flat();
}
