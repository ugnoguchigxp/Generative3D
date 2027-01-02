/** What the pieces of a car are, and what all who make them share. */
import type { Solid } from "../solid";
import type { V } from "../vector";
import { box, twice, type sheets } from "./panels";

export const stuffs = [
	"paint",
	"second",
	"trim",
	"gloss",
	"glass",
	"lens",
	"bowl",
	"lit",
	"red",
	"ruby",
	"ember",
	"amber",
	"alu",
	"chrome",
	"brass",
	"wood",
	"steel",
	"rubber",
	"dark",
	"seat",
	"load",
	"cloth",
	"plate",
] as const;
export type StuffName = (typeof stuffs)[number];
export type Part = {
	name: string;
	stuff: StuffName;
	shape: Solid;
	on?: string;
};
/** Where some of its parts turn; `roll`: a wheel does, for as long as the car goes. */
export type Joined = {
	name: string;
	at: V;
	about: V;
	most: number;
	roll?: true;
	/** It does not turn about that line but goes along it, `most` metres. */
	slides?: true;
};
export type Find = ReturnType<typeof sheets>;
export type Add = (
	name: string,
	stuff: StuffName,
	shape: Solid,
	on?: string,
) => void;
/** The twin of a piece, on the other side. */
export const other = (piece: Solid): Solid => {
	const all = both(piece);
	const first = piece.position.length;
	return {
		position: all.position.slice(first),
		normal: all.normal.slice(first),
		index: all.index.slice(piece.index.length).map((i) => i - first / 3),
	};
};
/** A piece and its twin on the other side. */
export const both = (piece: Solid) => {
	const out = box();
	twice(out, piece);
	return out;
};
