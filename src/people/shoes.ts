/** Shoes and socks on a person's own feet. */
import { dice, type Person } from "./asked";
import { tights } from "./choices";
import { builder, lerp, mixed } from "./extras-mesh";
import type { Model } from "./model";
import type { Made } from "./person";
import type { Rig } from "./rig";
import {
	ANKLE,
	guard,
	guardArt,
	heldAt,
	windLeg,
	woundTo,
	wrapsArt,
} from "./leg-wraps";
import { OPEN, shoeArt } from "./shoes-art";
import { footer } from "./shoes-foot";
import { footwear, type Footwear } from "./shoes-kinds";
import {
	bow,
	heightAt,
	lastOf,
	shaft,
	sole,
	studs,
	tongue,
	upper,
} from "./shoes-last";
import { sock, sockArt, straps, thong } from "./shoes-straps";
import { tied, turned } from "./shoes-turned";
import { HIGH, stocking, stockingArt } from "./stockings";
import type { Worn } from "./wear";
import { inBoots, overBoots, overLaces } from "./wear-kind";
import { garments } from "./wear-kinds";
import { KNEE } from "./wear-mesh";

export type { Footwear, Use } from "./shoes-kinds";
export const shoes: Footwear[] = footwear.map(
	({ name, label, wear, sex, colours, trims }) => ({
		name,
		label,
		wear,
		sex,
		colours,
		trims,
	}),
);

interface Shod extends Omit<Worn, "pressed"> {
	/** How far the soles reach below the floor of bare feet: the person is raised by as much. */
	lift: number;
}

export function shoemaker(model: Model, rig: Rig) {
	const feet = footer(model, rig);
	return (made: Made, person: Person): Shod => {
		const { wear } = person;
		const kind = footwear.find((k) => k.name === wear.shoes);
		const hidden = new Uint8Array(model.corners);
		if (!kind?.shape) return { pieces: [], hidden, lift: 0 };
		const shape = kind.turned ? turned(kind.shape, wear) : kind.shape;
		const d = dice(person.seed * 97 + 11);
		const thrown = d.next() < shape.socks;
		const stocked = wear.stockings !== "none" && !kind.straps;
		const socked = thrown && !stocked;
		const rise = d.in(0.06, 0.115);
		const dark = mixed(wear.bottomColour, "#26232b", 0.55);
		const hose = tights.find(({ name }) => name === wear.tights);
		const colour = hose?.to
			? hose.colour!
			: kind.wear.includes("formal")
				? dark
				: kind.straps === "cords"
					? "#e4e0d6"
					: d.of([
							"#e4e0d6",
							"#e4e0d6",
							mixed(wear.trimColour, "#cfcac0", 0.5),
							dark,
						]);
		const legs = garments.bottom.find((it) => it.name === wear.bottom)?.bottom;
		const below = overBoots(legs, wear.shoes);
		const mesh = builder();
		const stockings = builder();
		const wraps = builder();
		const long = builder();
		const guards = builder();
		/** Trousers, but not those that a dress is worn in place of. */
		const drawn = garments.top.find((it) => it.name === wear.top)?.dress
			? undefined
			: legs;
		const winds = drawn?.shape === "skirt" ? 0 : woundTo(wear);
		for (const foot of feet(made)) {
			const last = lastOf(foot, shape);
			const under = shape.studs ?? 0;
			sole(mesh, foot, last, { ...shape, lift: shape.lift - under });
			if (under) studs(mesh, foot, last, shape.lift, under);
			// Under a trouser leg no more of it is made than shows.
			const own = below ? 0.165 : shape.shaft;
			const full =
				own === "tall"
					? foot.knee - 0.075
					: shape.shaft && own! * lerp(1, foot.scale, 0.5);
			// What a trouser leg hangs over is not seen, and would come through it.
			const covered =
				kind.turned && !!full && !winds && !!drawn && drawn.hem < full;
			const top = covered
				? Math.min(full, (drawn.hem + 0.03) * lerp(1, foot.scale, 0.5))
				: full;
			if (kind.straps === "cords")
				thong(mesh, foot, socked, kind.name === "waraji");
			else if (kind.straps === "bands")
				straps(mesh, foot, socked, kind.name === "wingedSandals");
			else {
				const room =
					(shape.room ?? 0.007) +
					(inBoots(legs, wear.shoes) ? 0.011 : 0) +
					(winds && kind.turned ? 0.0065 : 0);
				upper(mesh, foot, last, !!top);
				if (top) shaft(mesh, foot, last, top, room);
				else if (shape.tongue) tongue(mesh, foot, last);
				if (shape.bow && !overLaces(legs))
					bow(mesh, foot, last, top || 0, shape.room ?? 0);
				if (kind.turned && !covered) {
					const at = OPEN[1] - 1;
					tied(
						mesh,
						foot,
						wear.shoeTie,
						{ top: top || 0, room },
						{
							s: last.s[at]!,
							t: last.inner[at]!,
							gap: last.gap[at]!,
							y: last.high[at]!,
						},
					);
				}
			}
			// Socks for sandals of straw end at the ankle.
			const sockTop = !socked
				? 0
				: foot.ankle + (kind.straps === "cords" ? 0.034 : rise);
			if (socked) sock(stockings, foot, sockTop, !!kind.straps);
			// Under trousers no more of them is made than may be seen.
			const high = Math.min(
				lerp(foot.ankle, foot.knee, HIGH),
				drawn?.shape === "trousers" && drawn.hem < 0.2
					? (drawn.hem + 0.14) * lerp(1, foot.scale, 0.5)
					: Infinity,
				// Trousers gathered under the knee go into them there.
				drawn?.held === undefined
					? Infinity
					: lerp(
							foot.ankle,
							foot.knee,
							(drawn.held - 0.011 - ANKLE) / (KNEE - ANKLE),
						),
			);
			if (stocked)
				stocking(long, foot, high, top || 0, drawn?.held !== undefined);
			if (wear.wraps === "shinGuards") guard(guards, foot);
			const wound = winds && lerp(foot.ankle, foot.knee, winds);
			if (wound) {
				// They begin within the shoe, or where the foot begins over a low one.
				const from = Math.max(foot.ankle + 0.004, (top || 0) - 0.02);
				if (!top) sock(wraps, foot, from + 0.03, false);
				windLeg(wraps, foot, from, wound, wear);
			}
			foot.hide(hidden, (s) => {
				const stocking = (stocked ? high : sockTop) - 0.008;
				if (kind.straps) return socked ? stocking : 0;
				const shoe = s > last.s[OPEN[1]]! ? 0.2 : heightAt(last, s) - 0.007;
				return Math.max(
					shoe,
					stocking,
					(top || 0) - 0.012,
					// Trousers held by them cover what is over them, and else bare legs begin there.
					wound ? wound + (heldAt(drawn, wear) ? 0.012 : -0.02) : 0,
				);
			});
		}
		// Straw has its own colour, whatever is worn above.
		const trim =
			kind.straps === "cords"
				? kind.trims[person.seed % kind.trims.length]!
				: wear.trimColour;
		const pieces = [
			mesh.piece(
				"shoes",
				shoeArt(
					kind.name === "wingedSandals" ? "sandals" : kind.name,
					wear.shoeColour,
					trim,
					kind.turned && shape.shaft ? wear.shoeTie : "",
				),
			),
		];
		if (!wraps.empty())
			pieces.push(
				wraps.piece(
					"wraps",
					wrapsArt(wear.wrapsColour, wear.wraps === "suneate"),
				),
			);
		if (!long.empty())
			pieces.push(
				long.piece(
					"socks",
					stockingArt(
						wear.stockings,
						wear.stockingsColour,
						wear.stockingsTrimColour,
					),
				),
			);
		if (!guards.empty())
			pieces.push(guards.piece("wraps", guardArt(wear.wrapsColour)));
		if (!stockings.empty())
			pieces.push(stockings.piece("socks", sockArt(colour)));
		return { pieces, hidden, lift: shape.lift };
	};
}
