/** Geometry is in metres, centred on the page with +y up. Local placement
 * hints (at, box, target, points) range from 0 to 1 from the lower left. */
export type Point = readonly [number, number];
export type Box = { x: number; y: number; w: number; h: number };
export type Style = {
	fill?: string;
	stroke?: string;
	line?: number;
	dash?: readonly number[];
	ink?: string;
	size?: number;
	align?: "left" | "center" | "right";
};
export type Caption = string | (Style & { label: string; detail?: string });
export type Direction = "LR" | "RL" | "TB" | "BT";
export type Edge = Style & {
	from: string;
	to: string;
	arrow?: "end" | "none" | "both";
	via?: "top" | "bottom" | "left" | "right";
	label?: string;
};
type Annotation = Style & {
	/** Lower left corner, width and height. */
	box: readonly [number, number, number, number];
	label?: string;
} & (
		| { kind: "frame" | "bracket" }
		| { kind: "callout" | "leader"; target: Point }
	);
type NodeShape = "rect" | "round" | "diamond" | "circle" | "ellipse";
type Node = Style & {
	id: string;
	label: string;
	shape?: NodeShape;
	at?: Point;
};
type Row = Style & { id: string; label: string; text?: string } & (
		| { bar: readonly [number, number]; mark?: never }
		| { mark: number; bar?: never }
	);
export type Gantt = {
	kind: "gantt";
	columns: readonly string[];
	rows: readonly Row[];
	edges?: readonly Edge[];
};
export type Flow = {
	kind: "flow";
	nodes: readonly Node[];
	edges: readonly Edge[];
	direction?: Direction;
};
export type Triangle = { kind: "triangle"; inverted?: boolean } & (
	| { layers: readonly Caption[]; vertices?: never; label?: never }
	| {
			vertices: readonly [string, string, string];
			center?: string;
			layers?: never;
			label?: never;
	  }
	| { label?: string; layers?: never; vertices?: never }
);
export type Chevrons = {
	kind: "chevrons";
	items: readonly Caption[];
	direction?: Direction;
	tip?: number;
	notch?: number;
	flatStart?: boolean;
	flatEnd?: boolean;
};
export type Shape = { kind: "shape"; label?: string; direction?: Direction } & (
	| {
			shape:
				NodeShape | "trapezoid" | "parallelogram" | "arrow" | "doubleArrow";
	  }
	| { shape: "polygon"; points: readonly Point[] }
);
export type Diagram = Style & {
	title?: string;
	padding?: number;
	gap?: number;
	weight?: number;
	notes?: readonly Annotation[];
} & (
		| Gantt
		| Flow
		| Triangle
		| Chevrons
		| Shape
		| { kind: "text"; label: string }
		| { kind: "row" | "column"; items: readonly Diagram[] }
	);
export type Values = Diagram & {
	wide?: number;
	high?: number;
	/** Advance in metres at the given em size, supplied by the caller. */
	measure?: (text: string, size: number) => number;
};
export type Mark = Style &
	(
		| { kind: "rect" | "ellipse"; box: Box; radius?: number }
		| { kind: "path"; points: readonly Point[]; closed: boolean }
		| { kind: "text"; at: Point; value: string; size: number; width: number }
	);
export type Plan = {
	wide: number;
	high: number;
	marks: Mark[];
	issues: { where: string; reason: string }[];
};
