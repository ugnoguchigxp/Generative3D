/** What the parts of works/vinland give to its scripts and its tests, as far as those take it. */
import type { Impact, Liquid } from "../../../film/glassware/liquid";
import type { Point } from "../../../film/open-sea/ocean";
import type { Mesh } from "../../../src/algorithms/mesh";
import type { Row } from "../../../src/algorithms/solid/sections";
import type { PersonNow } from "../../../src/play/scene";
import type { Step } from "../../../src/play/ways";
import type { Around, PersonDrawn } from "../../../src/player/drawn";
import type { GlassKind } from "../../../src/things/kit/glassware";
import type { Thing } from "../../../src/things/kit/thing";
import type {
	BufferGeometry,
	BufferGeometryEventMap,
	Camera,
	Group,
	Mesh as ThreeMesh,
	MeshStandardMaterial,
	NormalBufferAttributes,
	Object3DEventMap,
	ShaderMaterial,
	Vector3,
} from "three";

export type Take = {
	seconds: number;
	levels: string;
	shapes: string;
	marks: number[];
};
export type Role =
	"leif" | "bjarni" | "eirik" | "tyrkir" | "sailor" | "thorir" | "gudrid";
export type Mood =
	| "calm"
	| "glad"
	| "laughing"
	| "surprised"
	| "angry"
	| "troubled"
	| "sad"
	| "relieved"
	| "grave"
	| "smirk"
	| "blazing"
	| "smitten"
	| "under"
	| "pained";
export type Who =
	| "語り"
	| "船乗り"
	| "レイフ"
	| "ビャルニ"
	| "エイリーク"
	| "テュルキル"
	| "トーリル";
export type Coast = {
	fjords: (
		iceland: Group<Object3DEventMap>,
		ice: Group<Object3DEventMap>,
		cape: Group<Object3DEventMap>,
		greenland: Group<Object3DEventMap>,
	) => void;
	littoral: (
		reef: Group<Object3DEventMap>,
		pine: Group<Object3DEventMap>,
		hills: Group<Object3DEventMap>,
	) => void;
};
export type Stranded = {
	leaders: Record<"thorir" | "gudrid", readonly [x: number, z: number]>;
	waiting: (readonly [
		seed: number,
		x: number,
		z: number,
		yaw: number,
		job?: "watch" | "sit",
	])[];
	shipward: (i: number) => number | undefined;
};
export type Crew = {
	stations: {
		aft: (readonly [
			number,
			number,
			number,
			number,
			("watch" | "sit" | "line")?,
		])[];
		waist: (readonly [
			number,
			number,
			number,
			number,
			("watch" | "sit" | "line")?,
		])[];
		fore: (readonly [
			number,
			number,
			number,
			number,
			("watch" | "sit" | "line")?,
		])[];
		captain: readonly [number, number];
		lookout: readonly [number, number];
		elder: readonly [number, number];
	};
	watchAt: (
		i: number,
	) => Record<"sailing" | "all" | "aftRail" | "foreRail", boolean>;
};
export type Homestead = {
	HARBOUR: number;
	homesteads: (parent: Group<Object3DEventMap>) => {
		isle: Group<Object3DEventMap>;
	};
};
export type Paths = {
	paths: { cut: number; role: Role; mood: Mood; way: Step[] }[];
};
export type Timing = {
	lines: {
		id: string;
		text: string;
		at: number;
		seconds: number;
		take: Take | undefined;
	}[];
	lead: number;
	moment: (time: number) => {
		u: number;
		i: number;
		fov: number;
		line:
			| {
					id: string;
					text: string;
					at: number;
					seconds: number;
					take: Take | undefined;
			  }
			| undefined;
		part: number;
	};
	duration: number;
	caption: (__0: {
		u: number;
		i: number;
		fov: number;
		line:
			| {
					id: string;
					text: string;
					at: number;
					seconds: number;
					take: Take | undefined;
			  }
			| undefined;
		part: number;
	}) => string;
	schedule: (audio: Record<string, Take>) => {
		id: string;
		text: string;
		at: number;
		seconds: number;
		take: Take | undefined;
	}[];
};
export type Haul = {
	haulAt: (seconds: number) => {
		tilt: number;
		anchor: Point;
		right: {
			held: boolean;
			contact: Point;
			to: Point;
			palm: Point;
			curl: number;
		};
		left: {
			held: boolean;
			contact: Point;
			to: Point;
			palm: Point;
			curl: number;
		};
	};
};
export type Script = {
	fps: number;
	script: { id: string; at: number; who: Who; text: string }[];
	plan: readonly (readonly [number, number])[];
	chapters: { from: number }[];
};
export type LabHand = {
	researcher: {
		seed: number;
		sex: number;
		age: number;
		costume: string;
		body: object;
		wear: { glovesColour: string };
	};
};
export type LabSamples = {
	sampleStand: () => Thing;
	sampleTube: (i: number) => {
		root: Group & { refresh?: () => void };
		shape: {
			kind: GlassKind;
			capacityMl: number;
			mm: number;
			measure: {
				bottom: number;
				top: number;
				fullMl: number;
				heightAt: (ml: number) => number;
				section: (y: number) => { radius: number; ml: number };
			};
			inner: Row[];
			marks: { ml: number; y: number; major: boolean }[];
			radius: number;
			height: number;
			flowBase: number;
			outerVertices: number;
			glass: Mesh;
			cork: Mesh | undefined;
			cap: Mesh | undefined;
		};
		stopper:
			| ThreeMesh<
					BufferGeometry<NormalBufferAttributes, BufferGeometryEventMap>,
					MeshStandardMaterial | ShaderMaterial,
					Object3DEventMap
			  >
			| undefined;
		sealed: boolean;
		capacityMl: number;
		height: number;
		radius: number;
		marks: { ml: number; y: number; major: boolean }[];
		heightAt: (ml: number) => number;
		volumeAt: (y: number) => number;
		retainedMl: number;
		set: (ml: number, appearance?: Liquid, impact?: Impact) => number;
		dispose: () => void;
	};
	transfer: (
		tube: {
			root: Group & { refresh?: () => void };
			shape: {
				kind: GlassKind;
				capacityMl: number;
				mm: number;
				measure: {
					bottom: number;
					top: number;
					fullMl: number;
					heightAt: (ml: number) => number;
					section: (y: number) => { radius: number; ml: number };
				};
				inner: Row[];
				marks: { ml: number; y: number; major: boolean }[];
				radius: number;
				height: number;
				flowBase: number;
				outerVertices: number;
				glass: Mesh;
				cork: Mesh | undefined;
				cap: Mesh | undefined;
			};
			stopper:
				| ThreeMesh<
						BufferGeometry<NormalBufferAttributes, BufferGeometryEventMap>,
						MeshStandardMaterial | ShaderMaterial,
						Object3DEventMap
				  >
				| undefined;
			sealed: boolean;
			capacityMl: number;
			height: number;
			radius: number;
			marks: { ml: number; y: number; major: boolean }[];
			heightAt: (ml: number) => number;
			volumeAt: (y: number) => number;
			retainedMl: number;
			set: (ml: number, appearance?: Liquid, impact?: Impact) => number;
			dispose: () => void;
		},
		u: number,
	) => { tip: Vector3; chip: Vector3; finger: Vector3; open: number };
};
export type Rigging = {
	drip: (u: number) => {
		night: number;
		dawn: number;
		stretch: number;
		size: number;
		fall: number;
		held: boolean;
	};
};
export type Mount = {
	gallop: (rider: {
		actor: PersonDrawn;
		bearings: {
			left: { palm: Vector3; sole: Vector3 };
			right: { palm: Vector3; sole: Vector3 };
		};
		pose: (
			now: PersonNow,
			second: number,
			targets: Record<string, Vector3>,
			stage?: Partial<Around>,
		) => void;
		face: (camera: Camera) => {
			head: { x: number; y: number; depth: number };
			left: { x?: number; y?: number; depth?: number; unavailable?: string };
			right: { x?: number; y?: number; depth?: number; unavailable?: string };
			occlusion: { unavailable: string };
			pupilAngle: { unavailable: string };
		};
	}) => {
		scene: Group<Object3DEventMap>;
		ride: (t: number) => object;
		dispose: () => void;
		links: {
			bit: Vector3;
			palm: Vector3;
			sole: Vector3;
			iron: Group<Object3DEventMap>;
			rein: {
				geometry: BufferGeometry<
					NormalBufferAttributes,
					BufferGeometryEventMap
				>;
				set: (
					a: Vector3,
					b: Vector3,
					out: number,
					sag: number,
					vertical?: boolean,
				) => void;
			};
			hanger: {
				geometry: BufferGeometry<
					NormalBufferAttributes,
					BufferGeometryEventMap
				>;
				set: (
					a: Vector3,
					b: Vector3,
					out: number,
					sag: number,
					vertical?: boolean,
				) => void;
			};
			set: (
				seat: Vector3,
				motion: {
					right?: number;
					left?: number;
					gait?: "walk" | "trot" | "canter" | "gallop";
					phase: number;
					pace: number;
				},
			) => void;
		}[];
		body: Group<Object3DEventMap>;
	};
};
export type Main = { default: { fps: number; duration: number } };
export type Episode = {
	episode: {
		revealOnCue: boolean;
		scenes: {
			to: number;
			lines: { text: string; from: number; to: number }[];
		}[];
	};
};
