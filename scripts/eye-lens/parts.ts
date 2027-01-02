/** What the parts of works/eye-lens give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";

export type Beat = {
	scene: number;
	start: number;
	end: number;
	view: View;
	text: string;
	voice: string;
	speech?: {
		start: number;
		take: {
			url: URL;
			offset: number;
			seconds: number;
			parts: [number, number][];
			levels?: string;
		};
	};
};
export type View =
	| "title"
	| "notice"
	| "holdEnd"
	| "fadeEnd"
	| "read"
	| "compare"
	| "test"
	| "cannot"
	| "blurOpen"
	| "removeCloudy"
	| "aphakicBlur"
	| "askWhere"
	| "thickGlasses"
	| "outerRays"
	| "unevenView"
	| "wishInside"
	| "hospitalDesk"
	| "studentNote"
	| "askReject"
	| "waitReject"
	| "ruleForeign"
	| "warPlane"
	| "canopyName"
	| "trayObserve"
	| "trayCompare"
	| "notShard"
	| "teamWork"
	| "latheTurn"
	| "date1949"
	| "date1950"
	| "calmResult"
	| "notClearYet"
	| "strongMyopia"
	| "sameShapeAsk"
	| "waitWhyBlur"
	| "mediumBlocks"
	| "indexCompare"
	| "focusEarly"
	| "thought"
	| "askCurve"
	| "waitCurve"
	| "flattenLens"
	| "focusMatch"
	| "clearChart"
	| "lecture1951"
	| "cautionFair"
	| "laterImprove"
	| "modernStand"
	| "modernScale"
	| "modernReach"
	| "recapLink"
	| "recapTwo"
	| "smaller"
	| "answer"
	| "closingAdvice"
	| "breath";
export type Name =
	| "白くにごったレンズを、取ったのに"
	| "目の外に、ぶ厚い眼鏡"
	| "医学生のひとことと、大きな壁"
	| "戦時中の記憶、飛行機の窓"
	| "破片ではなく、新しく削り出す"
	| "二つの日付――1949年と1950年"
	| "丸みをそろえたのに、ぼやけた！"
	| "光を曲げる力――材料のちがい"
	| "曲がり方を直す――焦点が合った！"
	| "すぐには認められなかった"
	| "いまの眼内レンズ"
	| "種明かしをもう一度";
export type Angle =
	| "title"
	| "pair"
	| "first"
	| "change"
	| "empty"
	| "eyes"
	| "glasses"
	| "tray"
	| "modern"
	| "reader"
	| "optician"
	| "student"
	| "mist"
	| "cloud"
	| "extract"
	| "hazeLift"
	| "blur"
	| "behind"
	| "glassSide"
	| "glassFace"
	| "enlarged"
	| "double"
	| "socket"
	| "hospital"
	| "ledger"
	| "desk"
	| "intern"
	| "metal"
	| "window"
	| "sky"
	| "bank"
	| "canopy"
	| "cockpit"
	| "sample"
	| "stock"
	| "workbench"
	| "tool"
	| "spin"
	| "case"
	| "edge"
	| "calendar"
	| "implant"
	| "profile"
	| "pastEyes"
	| "oldBlur"
	| "near"
	| "overlap"
	| "rack"
	| "shoulder"
	| "beam"
	| "fluid"
	| "indices"
	| "difference"
	| "refraction"
	| "early"
	| "spread"
	| "correct"
	| "retina"
	| "clear"
	| "matched"
	| "lectern"
	| "paper"
	| "slip"
	| "support"
	| "lensToReader"
	| "modernSide"
	| "scale"
	| "readRow"
	| "reveal"
	| "smile"
	| "depart"
	| "horizon";
export type Timing = {
	beats: Beat[];
	at: (time: number) => Beat;
	caption: (b: Beat) => string;
	chapters: { name: Name; scene: number; start: number; end: number }[];
	duration: number;
	fps: number;
	starts: Record<View, number>;
	focalRatio: (lensRelativePower: number) => number;
	relativePower: (nLens: number, curvatureScale?: number) => number;
	N_NATURAL: number;
	N_PMMA: number;
	MATCHED_PMMA_CURVATURE: number;
};
export type Script = {
	scenes: readonly { lines: readonly (readonly [View, string, number?])[] }[];
	speaker: (view: View) => "語り" | "技師" | "患者";
	credit: string;
};
export type Assets = {
	assets: Record<
		| "eye"
		| "chart"
		| "glasses"
		| "tray"
		| "lathe"
		| "lenses"
		| "clinic"
		| "journal"
		| "modern",
		URL
	>;
};
export type EpisodePart = { episode: Episode };
export type Shots = {
	cuts: { angle: Angle; view: View; from: number; until: number }[];
	framing: (b: Beat) => {
		angle: Angle;
		view: View;
		from: number;
		until: number;
	};
};
export type Track = {
	music: URL[];
	effects: { url: URL; start: number; rate?: number; duration?: number }[];
	clips: { start: number; duration: number }[];
};
