/** Somebody has hands at work on whoever sits before them: they go a step nearer, and the pincers are at that mouth, their palms at the body, or round the wrist that is up against them. */
import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { acting } from "../src/acting/act";
import { weights } from "../src/acting/faces";
import { registered } from "../scripts/play/registered";
import { drawnModel } from "../src/props/modelled";
import { palmOf, placed, soleOf } from "./acting.fixture";
import {
	type Id,
	middleOf,
	pairs,
	PICTURE,
	played,
	rig,
	type Scene2,
	things,
} from "./acting-two.fixture";

const pincers = drawnModel("toothpliers")({});
const mirror = drawnModel("mouthmirror")({});
Object.assign(things, {
	toothpliers: pincers,
	mouthmirror: mirror,
	sickbed: drawnModel("sickbed")({}),
	opchair: drawnModel("opchair")({}),
});
/** The middle of somebody's lips. */
function lipsOf(s: Scene2, id: Id, second: number) {
	const { at } = s.cast[id].dressed.made;
	const v = rig.marks.lip2!;
	const own = <T>(of: ArrayLike<T>, many: number) =>
		Array.from({ length: many }, (_, k) => of[v * many + k]!);
	return middleOf(
		placed(s.cast[id], s.at(id, second).acted).shape({
			at: Float32Array.from(own(at, 3)),
			of: Uint8Array.from(own(rig.of, 4)),
			hold: Uint8Array.from(own(rig.hold, 4)),
		}),
	);
}

test.each([
	[1, "under", "pull"],
	[3, "under", "pull"],
	[5, "troubled", "pull"],
	[8, "under", "pull"],
	[1, "calm", "treat"],
	[5, "troubled", "treat"],
	[8, "calm", "treat"],
] as const)(
	"what is in the hand is at the mouth of the other, and nothing leaps: the pair %i, who is %s, to %s",
	(i, mood, how) => {
		const [what, thing] =
			how === "pull"
				? (["toothpliers", pincers] as const)
				: (["mouthmirror", mirror] as const);
		const s = played(
			pairs[i]!,
			[
				[
					{ do: "sit", who: "one", on: "opchair", already: true },
					{ do: "feel", who: "one", mood },
				],
				{ do: "use", who: "two", what, how, on: "one" },
			],
			{
				one: "floor-middle",
				opchair: "floor-middle",
				two: "floor-middle-beside",
				[what]: "two",
			},
			{ floor: registered.stages.room! },
		);
		const { from, to } = s.events.at(-1)!;
		const tip = new Vector3(...thing.uses![how]!.at).applyMatrix4(
			s.at("two", (from + to) / 2).acted.holds!,
		);
		const off = tip.distanceTo(lipsOf(s, "one", (from + to) / 2));
		let [palm, sole] = [0, 0];
		const own = (["left", "right"] as const).map((side) => ({
			palm: palmOf(s.cast.two, side),
			sole: soleOf(s.cast.two, side),
		}));
		const at = (t: number) => {
			const body = placed(s.cast.two, s.at("two", t).acted);
			return own.map(({ palm, sole }) => ({
				palm: middleOf(body.shape(palm)),
				sole: middleOf(body.shape(sole)),
			}));
		};
		let last = at(from);
		for (let t = from + PICTURE; t < to; t += PICTURE) {
			const now = at(t);
			for (const [k, it] of now.entries()) {
				palm = Math.max(palm, it.palm.distanceTo(last[k]!.palm));
				sole = Math.max(sole, it.sole.distanceTo(last[k]!.sole));
			}
			last = now;
		}
		expect(off).toBeLessThan(0.13);
		expect(palm).toBeLessThan(0.065);
		// (A foot that goes a step.)
		expect(sole).toBeLessThan(0.09);
	},
);

test("the pincers follow the raised mouth on seek without moving the operator's feet", () => {
	const s = played(
		pairs[5]!,
		[
			{ do: "sit", who: "one", on: "opchair", already: true },
			{ do: "use", who: "two", what: "toothpliers", how: "pull", on: "one" },
		],
		{
			one: "floor-middle",
			opchair: "floor-middle",
			two: "floor-middle-beside",
			toothpliers: "two",
		},
		{ floor: registered.stages.room! },
	);
	const { from, to } = s.events.at(-1)!;
	const second = (from + to) / 2;
	const perform = acting(s.cast.two.built);
	const lips = lipsOf(s, "one", second);
	const target = (rise: number) => {
		const at = lips.clone().add(new Vector3(0, rise, 0));
		const { all, around } = s.scene(second);
		const pose = perform(all.people.get("two")!, second, {
			...around,
			mouth: (id) => (id === "one" ? at : undefined),
		});
		const tip = new Vector3(...pincers.uses!.pull!.at).applyMatrix4(
			pose.holds!,
		);
		// The tip starts 12 mm in front of the lips and travels 34 mm.
		expect(tip.distanceTo(at)).toBeLessThan(0.047);
		const feet = ["left", "right"].map((side) =>
			pose.bones.at(side + "_foot").applyMatrix4(pose.root),
		);
		return { tip, feet };
	};
	const low = target(0);
	const high = target(0.075);
	expect(high.tip.y - low.tip.y).toBeGreaterThan(0.06);
	expect(high.feet).toEqual(low.feet);
	expect(target(0)).toEqual(low);
});

test("a tool that treats somebody stays in their mouth from one group to the next, as they put up a hand", () => {
	const treat = {
		do: "use",
		who: "two",
		what: "mouthmirror",
		how: "treat",
		on: "one",
	} as const;
	const s = played(
		pairs[5]!,
		[
			{ do: "sit", who: "one", on: "opchair", already: true },
			treat,
			[treat, { do: "gesture", who: "one", how: "raise-hand" }],
		],
		{
			one: "floor-middle",
			opchair: "floor-middle",
			two: "floor-middle-beside",
			mouthmirror: "two",
		},
		{ floor: registered.stages.room! },
	);
	const raised = s.events.at(-1)!;
	for (let t = raised.from - 1; t < raised.from + 1.4; t += 0.1) {
		const tip = new Vector3(...mirror.uses!.treat!.at).applyMatrix4(
			s.at("two", t).acted.holds!,
		);
		expect(tip.distanceTo(lipsOf(s, "one", t))).toBeLessThan(0.13);
	}
});

test.each([
	["tend", 5],
	["tend", 8],
	["tend-leg", 1],
	["tend-leg", 3],
] as const)(
	"hands that %s are at whoever sits there: the pair %i",
	(how, i) => {
		const s = played(
			pairs[i]!,
			[
				{ do: "sit", who: "one", on: "opchair", already: true },
				{ do: "gesture", who: "two", how, to: "one" },
			],
			{
				one: "floor-middle",
				opchair: "floor-middle",
				two: "floor-middle-beside",
			},
			{ floor: registered.stages.room! },
		);
		const { from, to } = s.events.at(-1)!;
		const second = (from + to) / 2;
		const { made } = s.cast.one.dressed;
		const them = placed(s.cast.one, s.at("one", second).acted).shape({
			at: made.at,
			of: rig.of,
			hold: rig.hold,
		});
		const off = (["left", "right"] as const).map((side) => {
			const palm = middleOf(
				placed(s.cast.two, s.at("two", second).acted).shape(
					palmOf(s.cast.two, side),
				),
			);
			let near = Number.POSITIVE_INFINITY;
			for (let v = 0; v < them.length; v += 3)
				near = Math.min(
					near,
					palm.distanceTo(new Vector3(them[v], them[v + 1], them[v + 2])),
				);
			return near;
		});
		expect(Math.min(...off)).toBeLessThan(0.16);
		// (At a leg the one hand is on it, and the other works before that.)
		expect(Math.max(...off)).toBeLessThan(how === "tend-leg" ? 0.28 : 0.26);
	},
);

test.each([
	[1, "under"],
	[3, "under"],
	[5, "under"],
	[8, "under"],
	[1, "calm"],
	[8, "calm"],
] as const)(
	"who writhes is held by the wrist, by both hands, and nothing leaps: the pair %i, who is %s",
	(i, mood) => {
		const s = played(
			pairs[i]!,
			[
				[
					{ do: "sit", who: "one", on: "sickbed", already: true },
					{ do: "feel", who: "one", mood },
				],
				[
					// (It goes on as long as somebody speaks.)
					{
						do: "narrate",
						text: "それでも、その人はもがきます。おさえるのも、たいへんな、ひと苦労でした。",
					},
					{ do: "gesture", who: "one", how: "writhe", to: "two" },
					{ do: "gesture", who: "two", how: "hold-down", to: "one" },
				],
			],
			{
				one: "floor-middle-beside",
				sickbed: "floor-middle-beside",
				two: "floor-middle",
			},
			{ floor: registered.stages.room! },
		);
		const { from, to } = s.events.at(-1)!;
		const own = (["left", "right"] as const).map((side) =>
			palmOf(s.cast.two, side),
		);
		const theirs = palmOf(s.cast.one, "right");
		const soles = (["left", "right"] as const).map((side) =>
			soleOf(s.cast.two, side),
		);
		const at = (t: number) => {
			const { acted } = s.at("one", t);
			const holds = placed(s.cast.two, s.at("two", t).acted);
			return {
				wrist: acted.bones.at("right_hand").applyMatrix4(acted.root),
				palms: [
					...own.map((it) => middleOf(holds.shape(it))),
					middleOf(placed(s.cast.one, acted).shape(theirs)),
				],
				soles: soles.map((it) => middleOf(holds.shape(it))),
			};
		};
		expect(to - from).toBeGreaterThan(5.5);
		let [near, far, leap, slides] = [0, 0, 0, 0];
		let last = at(from);
		/** They have turned to them and have hold of it, and are not yet about to let go. */
		const [holds, lets] = [from + 2.4, to - 1.6];
		const stood = at(holds).soles;
		for (let t = from + PICTURE; t < to; t += PICTURE) {
			const now = at(t);
			for (const [k, it] of now.palms.entries())
				leap = Math.max(leap, it.distanceTo(last.palms[k]!));
			if (t > holds && t < lets) {
				const off = now.palms.slice(0, 2).map((it) => it.distanceTo(now.wrist));
				near = Math.max(near, Math.min(...off));
				far = Math.max(far, Math.max(...off));
				for (const [k, it] of now.soles.entries())
					slides = Math.max(slides, it.distanceTo(stood[k]!));
			}
			last = now;
		}
		if (process.env.ACTING) console.log(i, mood, { near, far, leap, slides });
		// (From the middle of a palm; the arm that is further off does not always come round.)
		expect(near).toBeLessThan(0.11);
		expect(far).toBeLessThan(0.19);
		expect(leap).toBeLessThan(0.065);
		// (Whoever they hold wrenches at them, and they stand where they stand.)
		expect(slides).toBeLessThan(0.01);
	},
);

test("a leg is seen to in whichever order it is written, and nothing breaks at one who stands or at a thing", () => {
	const at = {
		one: "floor-middle",
		opchair: "floor-middle",
		two: "floor-middle-beside",
	};
	const stage = { floor: registered.stages.room! };
	const sits = { do: "sit", who: "one", on: "opchair", already: true } as const;
	const tends = (to: string) =>
		({ do: "gesture", who: "two", how: "tend-leg", to }) as const;
	const later = (events: Parameters<typeof played>[1]) => {
		const s = played(pairs[1]!, events, at, stage);
		const { from, to } = s.events.at(-1)!;
		return s.at("two", (from + to) / 2);
	};
	const [first, last] = [
		later([[sits, tends("one")]]),
		later([[tends("one"), sits]]),
	];
	expect(last.now.yaw).toBeCloseTo(first.now.yaw, 6);
	for (const to of ["one", "opchair"]) {
		const { now, acted } = later([tends(to)]);
		expect(now.gesture?.how).toBe("tend-leg");
		for (const side of ["left", "right"])
			expect(acted.bones.at(`${side}_hand`).length()).toBeLessThan(3);
	}
	// (Nor is anybody held by a wrist that is not up.)
	const holds = {
		do: "gesture",
		who: "two",
		how: "hold-down",
		to: "one",
	} as const;
	expect(() => later([sits, holds])).toThrow("noWrist");
	expect(() => later([holds])).toThrow("noWrist");
	expect(() => later([{ ...holds, to: "opchair" }])).toThrow("noWrist");
});

test("a mouth that is open for the pincers goes over into the cry without closing", () => {
	const s = played(
		pairs[1]!,
		[
			{ do: "sit", who: "one", on: "opchair", already: true },
			[
				{ do: "use", who: "two", what: "toothpliers", how: "pull", on: "one" },
				{ do: "feel", who: "one", mood: "pained" },
			],
		],
		{
			one: "floor-middle",
			opchair: "floor-middle",
			two: "floor-middle-beside",
			toothpliers: "two",
		},
		{ floor: registered.stages.room! },
	);
	const { from, to } = s.events.at(-1)!;
	let [last, leap, most] = [weights(s.at("one", from).now, 1), 0, 0];
	for (let t = from; t < Math.min(to, from + 3); t += 1 / 60) {
		const now = weights(s.at("one", t).now, 1);
		for (const [k, it] of now.entries())
			leap = Math.max(leap, Math.abs(it - last[k]!));
		most = Math.max(most, now.at(-2)!);
		last = now;
	}
	// (1 is as far as for an “ah”.)
	expect(most).toBeGreaterThan(0.62);
	expect(leap).toBeLessThan(0.2);
});
