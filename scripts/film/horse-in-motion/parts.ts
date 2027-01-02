/** What the parts of works/horse-in-motion give to its scripts and its tests, as far as those take it. */
import type { Horse } from "../../../src/algorithms/horse";
import type { Pose } from "../../../src/algorithms/horse/motion/stance";
import type {
	BufferGeometry,
	BufferGeometryEventMap,
	Group,
	Material,
	MaterialEventMap,
	Mesh,
	NormalBufferAttributes,
	Object3DEventMap,
	Texture,
	TextureEventMap,
	Vector3,
} from "three";

export type PlateCamera = {
	finishes: (grain: Texture<unknown, TextureEventMap>) => object;
};
export type Shutter = {
	shutter: (m: object) => () => {
		object: Group<Object3DEventMap>;
		hook: Vector3;
		set: (contact: number, release: number, open: number) => void;
	};
};
export type Track = {
	hang: (
		thread: Mesh<
			BufferGeometry<NormalBufferAttributes, BufferGeometryEventMap>,
			Material<MaterialEventMap> | Material<MaterialEventMap>[],
			Object3DEventMap
		>,
		hook: Vector3,
		length: number,
		yaw: number,
		drop: number,
	) => void;
};
export type Sallie = {
	sallie: () => {
		horse: Horse;
		run: (f: number) => Pose;
		wait: (s: number) => Pose;
	};
	waiting: (s: number) => Record<"phase" | "pace" | "left" | "right", number>;
};
export type Rehearsal = {
	chest: number;
	photoAt: (t: number) => number;
	shutters: number[];
	taps: { at: number; foot: string }[];
	travelled: (t: number) => number;
	wires: number[];
};
export type Episode = {
	episode: {
		title: string;
		titleAt: number;
		scenes: {
			from: number;
			to: number;
			lines: { from: number; to: number; who?: string; text: string }[];
		}[];
	};
	lines: { who?: string; from: number; to: number; text: string }[];
};
export type Main = { default: { duration: number } };
export type Script = {
	announced: { lead: string; main: string };
	shots: readonly (readonly [
		number,
		number,
		string,
		"実" | "—" | "速歩" | "緩",
		string,
	])[];
	script: { at: number; text: string; who: string }[];
};
export type Timing = {
	duration: number;
	edit: (t: number) => { n: number; f: number; metres: number };
	leaf: (t: number) => { index: number };
	opening: number;
	shutters: { at: number; i: number }[];
	taps: {
		at: number;
		foot: "RH" | "LH" | "RF" | "LF";
		slow: boolean;
		trot: boolean;
	}[];
};
export type Ride = { released: (t: number) => number };
export type Titles = { words: (t: number) => string | undefined };
export type Lengths = { speech: [number, number, number?][] };
export type Subtitles = { splitAt: (text: string) => number | undefined };
