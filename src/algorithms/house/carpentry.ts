/** What is built of beams, boards and tubes (../works), put with the pieces of a house: so that one shape holds both. */
import type { V } from "../vector";
import { stuffs as own, type Stuff, type Works } from "../works";
import { type Built, corner, type Frame, type Of, toned } from "./pieces";

/** `of`: what a piece of each stuff is here; its shade goes over the tint. */
export function carpentry(
	out: Built,
	f: Frame,
	{ position, normal, look, grain, index }: Works,
	of: (stuff: Stuff) => Omit<Of, "seed">,
) {
	const first = out.position.length / 3;
	const kinds = new Map<number, Omit<Of, "seed">>();
	for (let i = 0; i < position.length / 3; i++) {
		const three = (list: readonly number[]): V => [
			list[i * 3]!,
			list[i * 3 + 1]!,
			list[i * 3 + 2]!,
		];
		const [kind, shade, seed, open] = look.slice(i * 4, i * 4 + 4) as [
			number,
			number,
			number,
			number,
		];
		const as = kinds.get(kind) ?? of(own[kind]!);
		kinds.set(kind, as);
		corner(
			out,
			f,
			three(position),
			three(normal),
			{ stuff: as.stuff, tint: toned(as.tint, shade), seed: seed % 256 },
			[grain[i * 2]!, grain[i * 2 + 1]!],
			open,
		);
	}
	for (const i of index) out.index.push(first + i);
}
