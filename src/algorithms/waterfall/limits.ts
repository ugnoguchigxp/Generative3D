import { both, listed, placed, positive, seeded, within } from "../limits";
import type { Place, WaterfallForm } from "./kinds";

/** What runs over rock may go aside from under the lip by so many times how long that is. */
const BESIDE = 8;
/** Places along the lip that the water is worked out for: more than any fall here has, and still made in some seconds. */
const PLACES = 1600;

function line(what: string, places: readonly Place[], least: number) {
	listed(what, places, least, 60);
	for (const place of places) {
		listed(`numbers of a place of ${what}`, place, 2, 2);
		for (const value of place) placed(`a place of ${what}`, value);
	}
}

/** Stops values that no sound waterfall would come of. */
export function check(form: WaterfallForm, seed: number) {
	seeded(seed);
	line("lip", form.lip, 2);
	listed("banks", form.banks, 2, 2);
	for (const bank of form.banks) line("banks", bank, 1);
	const { high, rock } = form;
	within("high", high, 0.5, 1000);
	positive("fine", form.fine);
	const [a, b] = [form.lip[0]!, form.lip.at(-1)!];
	within(
		"how far apart the ends of the lip are",
		Math.hypot(b[0] - a[0], b[1] - a[1]),
		2 * form.fine,
		Infinity,
	);
	within("rise", form.rise, 0, high);
	within("flow", form.flow, 0.001, 200_000);
	both("ragged", form.ragged, 0, Infinity);
	within("ragged (how high)", form.ragged[0], 0, high / 3);
	positive("ragged (how long)", form.ragged[1]);
	listed("ledges", form.ledges, 0, 12);
	let down = 0;
	for (const ledge of form.ledges) {
		listed("numbers of one of the ledges", ledge, 2, 3);
		within("ledges (how far down)", ledge[0], 0.02, high);
		within("ledges (how far out)", ledge[1], 0, 2 * high);
		within("ledges (how it slides)", ledge[2] ?? 0, 0, 4);
		down += ledge[0] + ledge[1] * TREAD;
	}
	listed("notches", form.notches, 0, 24);
	for (const notch of form.notches) {
		listed("numbers of one of the notches", notch, 3, 3);
		within("notches (where)", notch[0], 0, 1);
		positive("notches (how wide)", notch[1]);
		within("notches (how deep)", notch[2], 0, high / 3);
	}
	// (From where the lip is lowest.)
	const least =
		high -
		form.ragged[0] / 2 -
		Math.max(0, ...form.notches.map(([, , deep]) => deep));
	within("how far all ledges go down", down, 0, least * 0.95);
	within("uneven", form.uneven, 0, 1);
	within("lean", form.lean, 0, 1);
	within("fan", form.fan, 0, 6);
	listed("gathers", form.gathers ?? [], 0, 12);
	for (const { from, to, into } of form.gathers ?? []) {
		within("gathers.from", from, 0, high);
		within("gathers.to", to, from, high);
		listed("gathers.into", into, 1, 12);
		let ends = -BESIDE;
		for (const way of into) {
			listed("numbers of one of the ways of gathers", way, 2, 2);
			const [at, wide] = way;
			positive("gathers.into (how wide)", wide);
			// (Side by side, from the first to the last.)
			within("gathers.into (where)", at, ends + wide / 2 - 1e-9, 1 + BESIDE);
			ends = at + wide / 2;
		}
	}
	if (form.springs) {
		const { below, flow, over, ragged } = form.springs;
		within("springs.below", below, 0, high * 0.95);
		within("springs.flow", flow, 0.0001, 200_000);
		over.forEach((far, side) => {
			const bank = [form.lip.at(side ? -1 : 0)!, ...form.banks[side]!];
			const long = bank.reduce(
				(sum, [x, z], i) =>
					i ? sum + Math.hypot(x - bank[i - 1]![0], z - bank[i - 1]![1]) : 0,
				0,
			);
			within("springs.over (along its bank)", far, 0, long);
		});
		both("springs.ragged", ragged, 0, Infinity);
		within("springs.ragged (how high)", ragged[0], 0, (high - below) / 3);
		positive("springs.ragged (how long)", ragged[1]);
	}
	within("rock.cap", rock.cap, 0, high);
	within("rock.under", rock.under, 0, high);
	within("talus", form.talus, 0, (least - down) * 0.8);
	listed("river", form.river, 3, 3);
	within("river (how long)", form.river[0], 0.5, 5000);
	within("river (its slope)", form.river[1], 0, 0.3);
	within("river (how white)", form.river[2], 0, 1);
	within("pool", form.pool, 1, 5000);
	within("holds", form.holds, 0.05, 20);
	within("deep", form.deep, 0.3, 4);
	both("mist", form.mist, 0, 4);
}
/** The same once it is known how long the lip is. */
export const checkLong = (long: number, fine: number) =>
	within("places along the lip (a larger fine helps)", long / fine, 3, PLACES);

/** How far a step goes down for each metre out. */
export const TREAD = 0.12;
