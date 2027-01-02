/** Old towns of the Middle East: a plan from a few values and a seed, and all that is built on it. */
import { counted } from "../limits";
import { stuffs } from "../house/stuffs";
import { yard, type Yard } from "./build";
import { between, outward } from "./ground";
import { jeddahHouse } from "./jeddah";
import { mosque } from "./mosque";
import type { Medina, Plot } from "./plan";
import { sanaaHouse } from "./sanaa";
import { garden, ground, horizon, outskirts, spanning, square } from "./street";
import { yazdHouse } from "./yazd";

export {
	fittingNames,
	type Fitting,
	type FittingName,
	type Tree,
	type Yard,
} from "./build";
export {
	medina,
	medinaFloor,
	stroll,
	type Medina,
	type Plot,
	type Span,
} from "./plan";
export {
	settled,
	styleNames,
	valuesOf,
	type MedinaOptions,
	type MedinaValues,
	type StyleName,
} from "./styles";
export { viewNames, viewOf, type View, type ViewName } from "./views";

const BRICK = stuffs.indexOf("brick");
/** Bricks are small in these towns: their courses are closer than those of other houses here. */
export function finer({ shape: { look, grain } }: Yard) {
	for (let i = 0; i < look.length; i += 3) {
		if (look[i] !== BRICK) continue;
		const k = (i / 3) * 2;
		grain[k] = grain[k]! * 1.32;
		grain[k + 1] = grain[k + 1]! * 1.32;
	}
}
const houses = { yazd: yazdHouse, jeddah: jeddahHouse, sanaa: sanaaHouse };
/** One plot with all that stands on it. */
export function built(t: Medina, plot: Plot, into: Yard) {
	if (plot.use === "mosque") mosque(into, t, plot);
	else if (plot.use === "garden") garden(into, t, plot);
	else houses[t.values.style](into, t, plot);
}
/** A full wall against each former neighbour. Preserve the lane facades and the original plot's seed. */
export function medinaHouse(t: Medina, index: number) {
	counted("plot index", index, 0, t.plots.length - 1);
	const plot = t.plots[index]!;
	if (plot.use !== "house")
		throw new RangeError("The plot must contain a house");
	const out = yard();
	houses[t.values.style](out, t, plot, true);
	finer(out);
	const { a, b } = plot.sides[plot.door.side]!;
	const [x, z] = between(a, b, 0.5);
	const [dx, dz] = outward(a, b);
	return { ...out, front: { x, y: 0, z, turn: Math.atan2(dx, dz) } };
}

/** The town in pieces that are drawn or left out as one, each with a name that stays its own. */
export function* raised(t: Medina): Generator<[name: string, yard: Yard]> {
	const land = yard();
	ground(land, t);
	horizon(land, t);
	outskirts(land, t);
	yield ["land", land];
	const street = yard();
	for (const span of t.spans) spanning(street, t, span);
	square(street, t);
	finer(street);
	yield ["street", street];
	const cells = Map.groupBy(t.plots, ({ near, use, middle: [x, z] }) => {
		if (use === "mosque") return "mosque";
		const each = near ? 40 : 90;
		return `${near ? "near" : "far"} ${Math.floor(x / each)} ${Math.floor(z / each)}`;
	});
	for (const [name, plots] of cells) {
		const own = yard();
		for (const plot of plots) built(t, plot, own);
		finer(own);
		yield [name, own];
	}
}
