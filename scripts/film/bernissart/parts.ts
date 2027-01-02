/** What the parts of works/bernissart give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type {
	BufferGeometry,
	BufferGeometryEventMap,
	Group,
	Material,
	MaterialEventMap,
	Mesh,
	NormalBufferAttributes,
	Object3DEventMap,
} from "three";

export type Id = Key;
export type Key =
	| "object"
	| "first"
	| "silent"
	| "doubt"
	| "lost"
	| "question"
	| "lift"
	| "empty"
	| "plan"
	| "wire"
	| "short"
	| "wrong"
	| "trace"
	| "answer"
	| "credit"
	| "read"
	| "lamp"
	| "desk"
	| "wear"
	| "rig"
	| "foot"
	| "gold"
	| "leaf"
	| "ribs"
	| "blocks"
	| "none"
	| "pieces"
	| "floor"
	| "small"
	| "track"
	| "opening"
	| "hook"
	| "together"
	| "name"
	| "pull"
	| "straight"
	| "walk"
	| "strike"
	| "joint"
	| "more"
	| "echo"
	| "host"
	| "guess"
	| "nose"
	| "loose"
	| "bet"
	| "edge"
	| "jaw"
	| "match"
	| "word"
	| "limits"
	| "letter"
	| "predict"
	| "blast"
	| "fit"
	| "slab"
	| "visit"
	| "third"
	| "three"
	| "before"
	| "dinosaur"
	| "horn"
	| "ally"
	| "park"
	| "plate"
	| "dinner"
	| "joke"
	| "return"
	| "crumble"
	| "pit"
	| "tally"
	| "count"
	| "compareLeg"
	| "different"
	| "shaft"
	| "shuffle"
	| "record"
	| "unpack"
	| "check"
	| "choose"
	| "correct"
	| "restore"
	| "lesson"
	| "one"
	| "two"
	| "fingers"
	| "place"
	| "proof"
	| "rewrite"
	| "chapel"
	| "rope"
	| "stand"
	| "crowd"
	| "bend"
	| "brace"
	| "balance"
	| "tilt"
	| "compare"
	| "skin"
	| "uses"
	| "known"
	| "write"
	| "space"
	| "last"
	| "out";
export type Beat = {
	id: Key;
	scene: number;
	start: number;
	end: number;
	text: string;
	voice: string;
	speech?: { start: number; take: Take };
};
export type Take = { seconds: number; phrases?: number[][] };
export type Cut = { start: number; end: number; view: View; id: Key };
export type View =
	| "reverse"
	| "label"
	| "source"
	| "miner"
	| "pair"
	| "boy"
	| "guide"
	| "pastBoy"
	| "pastGuide"
	| "pinch"
	| "palms"
	| "invite";
export type Script = {
	cues: {
		name: string;
		lines: { id: Key; text: string; speaker: "n" | "k" | "c" | "m" | "r" }[];
	}[];
	names: Record<"n" | "k" | "c" | "m" | "r", string>;
	credit: string;
	title: string;
};
export type Main = { default: { fps: number; duration: number } };
export type EpisodePart = { episode: Episode };
export type Timing = {
	beats: Beat[];
	beatAt: (at: number) => Beat;
	moment: (id: Key) => number;
	speaking: (
		b: Beat,
		time: number,
	) => { since: number; long: number } | undefined;
	duration: number;
	fps: number;
};
export type Cuts = {
	cutAt: (time: number) => Cut;
	cuts: Cut[];
	forestElapsed: (time: number) => number;
	forestPause: number;
	landingTime: (elapsed: number) => number;
};
export type Titles = { numberedFingers: (b: Beat, t: number) => number };
export type Exhibits = {
	puzzlePose: (
		id: "plan" | "shuffle" | "record" | "unpack" | "choose" | "restore",
		t: number,
		i: number,
	) => { x: number; label: boolean; visible: boolean };
};
export type Pick = {
	pickaxe: (parent: Group<Object3DEventMap>) => Group<Object3DEventMap>;
	swing: (pick: Group<Object3DEventMap>, t: number) => void;
};
export type Mine = {
	tunnel: () => {
		g: Group<Object3DEventMap>;
		pick: Group<Object3DEventMap>;
		cart: { g: Group<Object3DEventMap>; space: number };
		seam: Group<Object3DEventMap>;
		crust: Mesh<
			BufferGeometry<NormalBufferAttributes, BufferGeometryEventMap>,
			Material<MaterialEventMap>,
			Object3DEventMap
		>;
		show: (id: string, t: number) => void;
		dispose: () => void;
	};
};
