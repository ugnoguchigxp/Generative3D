/** What hands set going where it stands: a candle that one moves under a thread, or a table that one gives a turn. */
import { type Group, Matrix4 } from "three";
import { about, add, sub, type V } from "../../algorithms/vector";
import type { Grip, Grips, PropDrawn } from "../../player/drawn";

export type Pushed = {
	/** Where each hand is that takes it, as it lies in its file. */
	hands: Pick<Grips, "left" | "right">;
	/** Metres that they take it with them: what does so are its parts called `lid`, and those of `with` that go by themselves besides. */
	by?: V;
	with?: string;
	/** Degrees that they turn it about the upright through its middle, with the clock as seen from above; it goes on by itself (`plays`). */
	spin?: number;
};
/** Of the time in which it comes open, the part after which no hand is on it any more. */
const LET = 0.36;
const gone = (much: number) => {
	const part = Math.min(1, much / LET);
	return part * part * (3 - 2 * part);
};
/** Hands go for it as for what is thin. */
const THIN = 0.05;

/** `middle`: where the middle of it all is in its file. */
export function pushes(
	{ hands, by = [0, 0, 0], spin = 0 }: Pushed,
	lid: Group,
	middle: V,
): NonNullable<PropDrawn["opens"]> {
	const with_ = ({ palm, into, along, ...grip }: Grip, much: number): Grip => {
		const turned = (it: V) =>
			about([0, 1, 0], (-spin * gone(much) * Math.PI) / 180, it);
		const goes = by.map((it) => it * gone(much)) as unknown as V;
		return {
			...grip,
			palm: add(turned(sub(palm, middle)), goes),
			into: turned(into),
			...(along && { along: turned(along) }),
		};
	};
	return {
		set(much) {
			const [x, y, z] = by.map((it) => it * gone(much)) as unknown as V;
			lid.matrix.copy(new Matrix4().makeTranslation(x, y, z));
			lid.matrixWorldNeedsUpdate = true;
		},
		grips: (much) => ({
			left: with_(hands.left, much),
			right: with_(hands.right, much),
			thick: THIN,
		}),
		inside: [0, 0, 0],
	};
}
