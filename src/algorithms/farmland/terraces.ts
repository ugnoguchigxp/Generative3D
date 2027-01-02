import { both, listed, placed, within } from "../limits";
import { fieldPlan, type FieldAsked, type Point } from "./field";
import {
	checkOutline,
	rimZ,
	type FieldOutline,
	type TerraceRim,
} from "./field-contour";
import { terraceChannels, type TerraceChannelAsked } from "./terrace-channels";

type Finish = "earth" | "stone";
type Step = Pick<FieldAsked, "wide" | "deep" | "bank"> & {
	rise: number;
	offset?: number;
	bow?: number;
	outline?: FieldOutline;
	slope?: number;
	finish?: Finish;
};
type Asked = {
	steps: readonly Step[];
	channels?: readonly TerraceChannelAsked[];
	at?: Point;
	turn?: number;
	/** Elevation of the ground at the downhill toe. */
	base?: number;
	/** Level ground between the field's bank and the slope below it. */
	verge?: number;
	/** Horizontal run of the retaining slope per metre of rise. */
	slope?: number;
};
type Vertex = readonly [number, number, number];
type Outline = TerraceRim & { y: number };
const curvedSamples = 48;

function quad(into: number[], a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
	into.push(...a, ...b, ...c, ...a, ...c, ...d);
}

function frontAt(outline: Outline, t: number): Vertex {
	const x = outline.left + (outline.right - outline.left) * t;
	return [x, outline.y, rimZ(outline, x, 1)];
}

function backAt(outline: Outline, t: number): Vertex {
	const x = outline.left + (outline.right - outline.left) * t;
	return [x, outline.y, rimZ(outline, x, 2)];
}

/** Move a curved riser up to the preceding field using the same edges as the mesh. */
function meetRims(below: TerraceRim, above: TerraceRim) {
	const left = Math.max(below.left, above.left);
	const right = Math.min(below.right, above.right);
	if (right <= left)
		throw new RangeError("each terrace step must meet the preceding step");
	const xAt = (rim: TerraceRim, i: number) =>
		rim.left + ((rim.right - rim.left) * i) / curvedSamples;
	const zAt = (rim: TerraceRim, x: number, side: 1 | 2) => {
		const t = ((x - rim.left) * curvedSamples) / (rim.right - rim.left);
		const i = Math.min(curvedSamples - 1, Math.floor(t));
		const a = rimZ(rim, xAt(rim, i), side);
		return a + (rimZ(rim, xAt(rim, i + 1), side) - a) * (t - i);
	};
	const stations = [
		left,
		right,
		...[below, above].flatMap((rim) =>
			Array.from({ length: curvedSamples - 1 }, (_, i) => xAt(rim, i + 1)),
		),
	].filter((x) => x >= left && x <= right);
	return (
		Math.min(...stations.map((x) => zAt(below, x, 2) - zAt(above, x, 1))) -
		0.018
	);
}

function joinSteps(
	ground: number[],
	earth: number[],
	below: Outline,
	above: Outline,
	base: number,
	samples: number,
) {
	for (let i = 0; i < samples; i++) {
		const a = i / samples;
		const b = (i + 1) / samples;
		quad(
			ground,
			frontAt(above, a),
			backAt(below, a),
			backAt(below, b),
			frontAt(above, b),
		);
	}
	const low = { ...below, y: base };
	const high = { ...above, y: base };
	quad(
		earth,
		frontAt(high, 0),
		backAt(low, 0),
		backAt(below, 0),
		frontAt(above, 0),
	);
	quad(
		earth,
		backAt(low, 1),
		frontAt(high, 1),
		frontAt(above, 1),
		backAt(below, 1),
	);
}

function hillside(
	tops: number[],
	faces: number[],
	earth: number[],
	top: Outline,
	toe: Outline,
	foot: Outline,
	samples: number,
) {
	for (let i = 0; i < samples; i++) {
		const a = i / samples;
		const b = (i + 1) / samples;
		quad(
			tops,
			backAt(top, a),
			frontAt(top, a),
			frontAt(top, b),
			backAt(top, b),
		);
		quad(
			faces,
			frontAt(toe, a),
			frontAt(toe, b),
			frontAt(top, b),
			frontAt(top, a),
		);
	}
	const sides = (upper: Outline, lower: Outline) => {
		quad(
			earth,
			backAt(lower, 0),
			frontAt(lower, 0),
			frontAt(upper, 0),
			backAt(upper, 0),
		);
		quad(
			earth,
			frontAt(lower, 1),
			backAt(lower, 1),
			backAt(upper, 1),
			frontAt(upper, 1),
		);
		const cuts = upper.profile ? samples : 1;
		for (let i = 0; i < cuts; i++) {
			const a = i / cuts;
			const b = (i + 1) / cuts;
			quad(
				earth,
				backAt(lower, b),
				backAt(lower, a),
				backAt(upper, a),
				backAt(upper, b),
			);
		}
	};
	sides(top, toe);
	if (toe.y <= foot.y) return;
	sides(toe, foot);
	for (let i = 0; i < samples; i++) {
		const a = i / samples;
		const b = (i + 1) / samples;
		quad(
			earth,
			frontAt(foot, a),
			frontAt(foot, b),
			frontAt(toe, b),
			frontAt(toe, a),
		);
	}
}

/** Plans a hillside from its lowest tier up. The local downhill direction is +Z. */
export function terracePlan({
	steps,
	channels = [],
	at = [0, 0],
	turn = 0,
	base = 0,
	verge = 0.32,
	slope = 0.62,
}: Asked) {
	listed("terrace steps", steps, 1, 40);
	both("terrace origin", at, -1e9, 1e9);
	placed("terrace angle", turn);
	placed("terrace base", base);
	within("terrace verge", verge, 0.08, 4);
	within("terrace slope", slope, 0, 4);
	const top: number[] = [];
	const stone: number[] = [];
	const earth: number[] = [];
	const slopes: { crown: Outline; toe: Outline }[] = [];
	let behind = 0;
	let bed = base;
	let last: Outline | undefined;
	const fields = steps.map(
		({
			wide,
			deep,
			bank,
			rise,
			offset = 0,
			bow = 0,
			outline,
			slope: lean = slope,
			finish = "earth",
		}) => {
			within("step rise", rise, 0.025, 6);
			placed("step offset", offset);
			within("step bow", bow, 0, wide * 0.25);
			within("retaining slope", lean, 0, 4);
			if (finish !== "earth" && finish !== "stone")
				throw new RangeError("unknown terrace finish");
			const draft = fieldPlan({ wide, deep, bank });
			if (outline) checkOutline(outline, deep);
			const profile = outline ? { wide, stations: outline } : undefined;
			const frontShift = outline
				? Math.max(...outline.map(([, front]) => front))
				: 0;
			const backShift = outline
				? Math.min(...outline.map(([, , back]) => back))
				: 0;
			const padding =
				2 * draft.bank.slope * draft.bank.high + draft.bank.wide + verge;
			const run = rise * lean;
			const toeRim = {
				left: offset - wide / 2 - padding - run,
				right: offset + wide / 2 + padding + run,
				front: 0,
				back: 0,
				bow,
				profile,
			};
			const toeFront =
				last?.profile && profile
					? meetRims(last, toeRim)
					: behind - bow - frontShift;
			const front = toeFront - run;
			const back = front - deep - 2 * padding;
			const next = bed + rise;
			const crown: Outline = {
				left: offset - wide / 2 - padding,
				right: offset + wide / 2 + padding,
				front,
				back,
				bow,
				profile,
				y: next - 0.013,
			};
			const toe: Outline = {
				...toeRim,
				front: toeFront,
				back,
				y: Math.max(base, bed - 0.013),
			};
			if (
				last &&
				Math.min(last.right, toe.right) <= Math.max(last.left, toe.left)
			)
				throw new RangeError("each terrace step must meet the preceding step");
			const spread = (bed - base) * 0.52;
			const foot = {
				...toe,
				left: toe.left - spread,
				right: toe.right + spread,
				y: base,
			};
			const samples = outline
				? curvedSamples
				: Math.min(24, Math.max(4, Math.ceil(wide / 1.1)));
			slopes.push({ crown, toe });
			if (last) joinSteps(top, earth, last, toe, base, samples);
			hillside(
				top,
				finish === "stone" ? stone : earth,
				earth,
				crown,
				toe,
				foot,
				samples,
			);
			last = crown;
			behind = back + backShift;
			bed = next;
			return {
				...draft,
				at: [offset, (front + back) / 2] as const,
				bed,
				bow,
				outline,
			};
		},
	);
	listed("terrace channels", channels, 0, steps.length - 1);
	return {
		at,
		turn,
		fields,
		top,
		earth,
		stone,
		channels: terraceChannels(fields, slopes, channels),
	};
}

export type TerracePlan = ReturnType<typeof terracePlan>;
