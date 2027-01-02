/** Draws the title of a work and the names under it, as solid letters: ./plan.ts says what may be asked of it. */
import { Group, type Object3D } from "three";
import { block, type Flat, raised } from "../../algorithms/solid";
import { smooth, type V } from "../../algorithms/vector";
import { lettersFor } from "../../parts/writing/load";
import type { PropDrawn } from "../../player/drawn";
import { celled } from "../cel";
import { BRASS, CREAM, shaped, WOOD } from "./kit";
import { laid, type Row, TIMES } from "./layout";
import { moves } from "./motions";
import {
	DEEP,
	grounds,
	motionOf,
	OFF,
	RIM,
	type Said,
	saidOf,
	sizeOf,
} from "./plan";

/** Metres from its middle to the front: the ground, what swims on that, how thick a letter is, and the rim. */
const [FACE, THICK, BEFORE] = [0, 0.055, 0.035];
/** The plate, and the letters of the names on it. */
const PLATE = { thick: 0.045, letters: 0.018, border: 0.014 } as const;
/** Seconds that a letter takes to come, and the plate; and how far before its place a letter is as it begins. */
const [COMES, PLATED, FROM] = [0.42, 0.5, 0.3];

const colours: Readonly<Record<Said["colour"], V>> = {
	sea: [0.15, 0.33, 0.36],
	ink: [0.17, 0.22, 0.36],
	moss: [0.24, 0.33, 0.24],
	wine: [0.38, 0.19, 0.21],
	clay: [0.52, 0.32, 0.24],
	slate: [0.27, 0.29, 0.33],
};
/** What is there to be read is held upright, where the light hardly gets: shade takes little from it. */
const READ: V = [0.93, 0.9, 0.88];
const paint = (colour: V, metal = 0, shade: V = [0.68, 0.64, 0.68]) => ({
	from: colour,
	to: colour,
	shade,
	...(metal && { metal }),
});
/** A board with round corners, so far to either side, up and down. */
function rounded(wide: number, high: number, round: number): Flat[] {
	const steps = 8;
	return [0, 1, 2, 3].flatMap((k) =>
		Array.from({ length: steps + 1 }, (_, i): Flat => {
			const a = ((k + i / steps) * Math.PI) / 2;
			const [x, y] = [
				k === 0 || k === 3 ? wide - round : round - wide,
				k < 2 ? high - round : round - high,
			];
			return [x + Math.cos(a) * round, y + Math.sin(a) * round];
		}),
	);
}
/** The edge of the ground, or of what goes so much further than that. */
function edgeOf(on: Said["on"], by: number): Flat[] {
	const { wide, high } = grounds[on];
	if (on === "board") return rounded(wide + by, high + by, 0.12 + by);
	return Array.from({ length: 96 }, (_, i): Flat => {
		const a = (i / 96) * 2 * Math.PI;
		return [Math.cos(a) * (wide + by), Math.sin(a) * (high + by)];
	});
}

/** The ground with its rim, on two feet. */
function setting(on: Said["on"], colour: V) {
	const { wide, high } = grounds[on];
	const own = shaped((out) =>
		raised(out, [edgeOf(on, 0.01)], [FACE - 0.05, FACE], { flush: true }),
	);
	const rim = shaped((out) =>
		raised(out, [edgeOf(on, RIM), edgeOf(on, 0)], [FACE - 0.06, BEFORE], {
			bevel: 0.022,
			edges: { steps: 3 },
		}),
	);
	const feet = shaped((out) => {
		for (const side of [-1, 1]) {
			const x = side * (on === "round" ? 0.36 : wide * 0.62);
			const low = -high - RIM - OFF;
			// (So high that they have hold of the rim, where that is round.)
			const up = on === "round" ? 0.16 : 0.1;
			block(
				out,
				[x - 0.13, low, -DEEP / 2],
				[x + 0.13, low + 0.055, DEEP / 2],
				0.012,
			);
			block(
				out,
				[x - 0.075, low + 0.05, -0.1],
				[x + 0.075, low + up, 0.07],
				0.012,
			);
		}
	});
	return celled([
		[own, paint(colour)],
		[rim, paint(BRASS, 0.7)],
		[feet, paint(WOOD)],
	]);
}

const letters = (
	rows: readonly Row[],
	from: number,
	thick: number,
	bevel: number,
) =>
	shaped((out) => {
		for (const { signs } of rows)
			for (const { drawings } of signs)
				for (const it of drawings)
					raised(out, it, [from, from + thick], { bevel, flush: true });
	});
/** Goes a little too far, and comes back. */
const springs = (t: number) => {
	const back = t - 1;
	return t >= 1 ? 1 : 1 + 2.4 * back ** 3 + 1.4 * back ** 2;
};
type Shown = {
	objects: Object3D[];
	set(second: number): void;
	dispose(): void;
};

/** All that is there once the letters have been fetched. */
async function lettered(said: Said): Promise<Shown> {
	const own = laid(said, await lettersFor("neat", said.title + said.names));
	const gone: { dispose(): void }[] = [];
	const others = moves[said.with]?.({
		laid: own,
		on: said.on,
		colour: colours[said.colour],
		face: FACE,
		front: THICK + 0.012,
	});
	if (others) gone.push(others);
	const when = others?.when ?? own.when;
	const signs = own.title.flatMap((row, i) =>
		row.signs.map((sign, k) => {
			const drawn = celled([
				[
					letters([{ ...row, signs: [sign] }], FACE, THICK, own.high * 0.018),
					paint(CREAM, 0, READ),
				],
			]);
			gone.push(drawn);
			const at = [sign.x, sign.y].map(([a, b]) => (a + b) / 2) as [
				number,
				number,
			];
			return { object: drawn.object, at, when: when[i]![k]! };
		}),
	);
	const { plate } = own;
	const plated =
		plate &&
		celled([
			[
				shaped((out) => {
					const edge = (by: number) =>
						rounded(
							plate.wide / 2 - by,
							plate.high / 2 - by,
							0.035 - by / 2,
						).map(([x, y]): Flat => [x, y + plate.y]);
					raised(out, [edge(0), edge(PLATE.border)], [0, PLATE.thick + 0.008], {
						bevel: 0.004,
						flush: true,
					});
				}),
				paint(BRASS, 0.7),
			],
			[
				shaped((out) =>
					raised(
						out,
						[
							rounded(
								plate.wide / 2 - 0.005,
								plate.high / 2 - 0.005,
								0.032,
							).map(([x, y]): Flat => [x, y + plate.y]),
						],
						[0, PLATE.thick],
						{ flush: true },
					),
				),
				paint(WOOD),
			],
			[
				letters(plate.names, PLATE.thick, PLATE.letters, 0.0025),
				paint(CREAM, 0, READ),
			],
		]);
	if (plated) gone.push(plated);
	return {
		objects: [
			...signs.map(({ object }) => object),
			...(plated ? [plated.object] : []),
			...(others?.objects ?? []),
		],
		set(second) {
			for (const { object, at, when } of signs) {
				const t = Math.min(1, (second - when) / COMES);
				object.visible = t > 0;
				if (!object.visible) continue;
				const much = Math.max(0.02, springs(t));
				object.matrix
					.makeScale(much, much, much)
					.setPosition(
						at[0] * (1 - much),
						at[1] * (1 - much),
						FROM * (1 - smooth(0, 0.8, t)),
					);
				object.matrixWorldNeedsUpdate = true;
			}
			if (plate && plated) {
				const t = Math.min(1, (second - TIMES.plate) / PLATED);
				plated.object.visible = t > 0;
				// (It opens from its middle to either side.)
				const wide = Math.max(0.02, smooth(0, 1, t));
				plated.object.matrix.makeScale(wide, 1, 1);
				plated.object.matrixWorldNeedsUpdate = true;
			}
			others?.set(second);
		},
		dispose() {
			for (const it of gone) it.dispose();
		},
	};
}

export function createTitlepiece(
	asked: Readonly<Record<string, unknown>> = {},
): PropDrawn {
	const said = saidOf(asked);
	const size = sizeOf(said);
	const object = new Group();
	object.matrixAutoUpdate = false;
	/** The middle of the ground is over that of the whole, which has feet. */
	const inner = new Group();
	inner.position.y = (OFF - (motionOf(said.with).over ?? 0)) / 2;
	object.add(inner);
	const ground = setting(said.on, colours[said.colour]);
	inner.add(ground.object);
	let shown: Shown | undefined;
	let over = false;
	let second = Infinity;
	const ready = lettered(said).then((own) => {
		if (over) return own.dispose();
		shown = own;
		inner.add(...own.objects);
		own.set(Number.isFinite(second) ? second : TIMES.plate + 1);
	});
	// (Whoever draws it asks whether that went well: ../../player/show.ts.)
	ready.catch(() => {});
	return {
		object,
		ready,
		grips: {},
		lies: size[1] / 2,
		floats: 0,
		runs(seconds) {
			second = Number.isNaN(seconds) ? 0 : seconds;
			shown?.set(Math.min(600, Math.max(0, second)));
		},
		bulks: () => [
			{
				from: [-size[0] / 2 + 0.1, 0, 0],
				to: [size[0] / 2 - 0.1, 0, 0],
				round: 0.1,
			},
		],
		dispose() {
			over = true;
			ground.dispose();
			shown?.dispose();
		},
	};
}
