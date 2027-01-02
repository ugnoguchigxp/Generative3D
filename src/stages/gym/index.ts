/**
 * A hall for sports with all that stands in it (docs/gyms.md): the shapes of ../../algorithms/gym, and the chairs, doors,
 * goals, nets and apparatus that it names, each made by the thing that everybody shares.
 */
import { type Gym, gym, type GymValues } from "../../algorithms/gym";
import { type Parts, standing } from "../../parts/gyms/standing";
import { apparatus } from "../../things/apparatus";
import { ballgoal } from "../../things/ballgoal";
import { barbell } from "../../things/barbell";
import { basketgoal } from "../../things/basketgoal";
import { bench } from "../../things/bench";
import { bigscreen } from "../../things/bigscreen";
import { bin } from "../../things/bin";
import { boxingring } from "../../things/boxingring";
import { chair } from "../../things/chair";
import { courtnet } from "../../things/courtnet";
import { curtain } from "../../things/curtain";
import { door } from "../../things/door";
import { gate } from "../../things/gate";
import { lamp } from "../../things/lamp";
import { lamppost } from "../../things/lamppost";
import { refstand } from "../../things/refstand";
import { surround } from "../../things/surround";
import { table } from "../../things/table";
import { tabletennis } from "../../things/tabletennis";
import { trampoline } from "../../things/trampoline";
import { wallbars } from "../../things/wallbars";
import { window } from "../../things/window";

const things: Record<string, (values: never) => { parts: Parts }> = {
	apparatus,
	ballgoal,
	barbell,
	basketgoal,
	bench,
	bigscreen,
	bin,
	boxingring,
	chair,
	courtnet,
	curtain,
	door,
	gate,
	lamp,
	lamppost,
	refstand,
	surround,
	table,
	tabletennis,
	trampoline,
	wallbars,
	window,
};
/** What was made once, by what was asked: whoever moves a slider asks for the same ones again. */
const made = new Map<string, Parts>();
function partsOf(thing: string, values: Readonly<Record<string, unknown>>) {
	const key = JSON.stringify([thing, values]);
	const own = made.get(key) ?? things[thing]!(values as never).parts;
	if (made.size > 200) made.clear();
	made.set(key, own);
	return own;
}
/** The same values and seed make the same. */
export function gymHall(values?: GymValues, seed?: number): Gym {
	const own = gym(values, seed);
	return { ...own, many: [...own.many, ...standing(own.stood, partsOf)] };
}
