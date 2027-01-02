/** People by number alone act a whole scene in numbers: they walk, pick a peach up, carry it up a bank, put it down. */
import { expect, test } from "bun:test";
import { Matrix4, Vector3 } from "three";
import { acting } from "../src/acting/act";
import { carrying, doing, leaning } from "../src/acting/lifting";
import { Bones } from "../src/acting/turns";
import { grips, skin } from "../src/props/giant-peach/shape";
import {
	acts,
	asked,
	both,
	frontOf,
	largest,
	palmOf,
	placed,
	player,
	talkative,
	times,
} from "./acting.fixture";

const people = acts.map(({ who, pace }) => player(who, undefined, pace));

test("taking the weight can change the rise without moving the grasp or the finish", () => {
	const lift = people[0]!.scene(people[0]!.table.events[2]!.from + 0.1).now
		.lift!;
	const rise = (part: number, seed: number) =>
		doing({ ...lift, how: lift.grasp + (1 - lift.grasp) * part }, false, seed);
	expect(rise(0, 0)).toEqual(rise(0, 16));
	expect(rise(0.4, 0).up).toBeGreaterThan(rise(0.4, 16).up);
	expect(rise(1, 0)).toEqual(rise(1, 16));
	for (const how of [0, lift.grasp / 2, lift.grasp, 1])
		expect(doing({ ...lift, how }, false, 8, 1)).toEqual(
			doing({ ...lift, how }, false, 8, 0),
		);
});

test("a loaded peach never overtakes the light one during the rise", () => {
	const empty = { ...grips, weight: 0 };
	for (const one of people.slice(0, asked.length)) {
		const light = acting(one.built);
		const up = one.table.events[2]!;
		for (const f of [0.66, 0.75, 0.762, 0.83, 0.852, 0.9, 0.96]) {
			const t = up.from + (up.to - up.from) * f;
			const { now, around } = one.scene(t);
			const { holds } = light(now, t, {
				...around,
				prop: (id) =>
					id === "peach"
						? { ...around.prop(id), grips: empty }
						: around.prop(id),
			});
			expect(one.at(t).holds!.elements[13]).toBeLessThan(holds!.elements[13]);
		}
	}
});

test("both palms are on their grips when the thing is taken, while it is carried, and when it is let go", () => {
	const miss = largest();
	const jump = largest();
	for (const [who, one] of people.entries()) {
		const palms = both.map((side) => ({ side, palm: palmOf(one, side) }));
		const [up, down] = [one.table.events[2]!, one.table.events[5]!];
		const { lifting, grasp } = one.built.body;
		const [has, lets] = [
			up.from + lifting * grasp,
			down.from + lifting * (1 - grasp),
		];
		const check = (second: number, thing: Matrix4) => {
			const body = placed(one, one.at(second));
			for (const { side, palm } of palms) {
				const at = body.shape(palm);
				const middle = new Vector3();
				for (let i = 0; i < at.length; i += 3)
					middle.add(new Vector3().fromArray(at, i));
				const grip = new Vector3(...grips[side].palm).applyMatrix4(thing);
				miss.put(
					grip.distanceTo(middle.divideScalar(at.length / 3)),
					who,
					second,
				);
			}
		};
		for (const [at, before] of [
			[has, true],
			[lets, false],
		] as const) {
			// Whichever side of the moment it is on, the thing is where it lies and where the hands have it.
			const [held, free] = before ? [1e-5, -1e-5] : [-1e-5, 1e-5];
			const { now, around } = one.scene(at + free);
			const lies = around.lying("peach", now.lift!.lies);
			check(at + free, lies);
			const { holds } = one.at(at + held);
			check(at + held, holds!);
			const [a, b] = [lies, holds!].map((it) =>
				new Vector3().setFromMatrixPosition(it),
			);
			jump.put(a!.distanceTo(b!), who, at);
		}
		for (const second of times(one, 0.23, has, lets))
			check(second, one.at(second).holds!);
	}
	miss.below(0.01);
	jump.below(0.001);
}, 60_000);

test("where one event ends and another begins not a joint is elsewhere", () => {
	const jump = largest();
	for (const who of [8, 11, 20, 21, 23])
		for (const does of [undefined, talkative]) {
			const one = player(asked[who]!, does);
			for (const { from, to } of one.table.events)
				for (const second of [from, to]) {
					const [before, after] = [-1e-6, 1e-6].map((by) =>
						placed(one, one.at(second + by)).joints(),
					);
					for (const [j, at] of before!.entries())
						jump.put(at.distanceTo(after![j]!), who, second);
				}
		}
	jump.below(0.001);
}, 60_000);

test("where one scene ends and the next goes on from it nobody is elsewhere, nor is the thing", () => {
	const jump = largest();
	for (const [who, one] of people.entries()) {
		const [end, start] = one.meeting();
		const [a, b] = [end, start].map((acted) => [
			...placed(one, acted).joints(),
			new Vector3().setFromMatrixPosition(acted.holds!),
		]);
		for (const [i, at] of a!.entries()) jump.put(at.distanceTo(b![i]!), who, 0);
	}
	jump.below(0.001);
});

test("the thing does not go into belly or breast", () => {
	const deep = largest();
	for (const [who, one] of people.entries()) {
		const front = frontOf(one);
		expect(front.at.length).toBeGreaterThan(150);
		const [up, down] = [one.table.events[2]!, one.table.events[5]!];
		for (const second of times(one, 0.11, up.from, down.to)) {
			const { now } = one.scene(second);
			if (!now.holds) continue;
			const acted = one.at(second);
			const back = acted.holds!.clone().invert();
			const at = placed(one, acted).shape(front);
			for (let i = 0; i < at.length; i += 3) {
				const place = new Vector3().fromArray(at, i).applyMatrix4(back);
				const far = place.length();
				if (far > 0.21) continue;
				const [x, y, z] = place.divideScalar(far).toArray();
				const out = skin(Math.acos(y / 1), Math.atan2(x, z));
				deep.put(Math.hypot(...out) - far, who, second);
			}
		}
	}
	deep.below(0.01);
}, 60_000);

test("a time looks the same whatever was asked for before it", () => {
	for (const one of people.slice(0, 6)) {
		const all = [...times(one, 1.37)];
		const [there, back] = [acting(one.built), acting(one.built)];
		const forth = all.map((second) => one.at(second, there));
		const other = all
			.toReversed()
			.map((second) => {
				// (And asked twice, as whoever looks at a thing in somebody's hands is.)
				one.at(second, back);
				return one.at(second, back);
			})
			.toReversed();
		for (const [i, a] of forth.entries()) {
			const b = other[i]!;
			expect(b.root.elements).toEqual(a.root.elements);
			expect(b.holds?.elements).toEqual(a.holds?.elements);
			expect(b.stance.hips.toArray()).toEqual(a.stance.hips.toArray());
			for (const [name, turn] of a.stance.turns)
				expect(b.stance.turns.get(name)!.toArray()).toEqual(turn.toArray());
		}
	}
});

test("what is held is in the same place whatever they look at", () => {
	for (const one of people.slice(0, 6)) {
		const act = acting(one.built);
		const [up, down] = [one.table.events[2]!, one.table.events[5]!];
		for (const second of times(one, 0.43, up.from, down.to)) {
			const { now, around } = one.scene(second);
			const { looks: _, ...rest } = now;
			const other = { ...rest, looks: { at: "washing-place", how: 1 } };
			const [a, b] = [rest, other].map((it) => act(it, second, around).holds);
			expect(b?.elements).toEqual(a?.elements);
		}
	}
});

test("with the same body, different actors balance the load and settle at different heights", () => {
	const built = player({ seed: 5 }).built;
	const hold = (seed: number) => carrying({ ...built, seed }, grips);
	expect(hold(10).middle.y - hold(1).middle.y).toBeGreaterThan(0.025);
	const balance = (seed: number, rise: number) => {
		const bones = new Bones(built, built.idle.at(0));
		leaning(bones, 1, seed, rise);
		return bones;
	};
	expect(balance(10, 1).hips.z).toBeLessThan(balance(1, 1).hips.z - 0.008);
	expect(
		balance(5, 0.76).turn("spine_2").angleTo(balance(5, 1).turn("spine_2")),
	).toBeGreaterThan(0.02);
});

test("more weight settles the same actor lower at the hips, shoulder and grip", () => {
	const built = people[0]!.built;
	const bear = (weight: number, rise = 1) => {
		const bones = new Bones(built, built.idle.at(0));
		leaning(bones, 1, built.seed, rise, weight);
		return bones;
	};
	const light = bear(0),
		medium = bear(0.5),
		heavy = bear(1);
	expect(heavy.hips.y).toBeLessThan(medium.hips.y);
	expect(medium.hips.y).toBeLessThan(light.hips.y);
	expect(heavy.hips.z).toBeLessThan(light.hips.z - 0.01);
	expect(bear(1, 0.76).hips.y).toBeLessThan(heavy.hips.y - 0.015);
	for (const side of both) {
		const arm = side + "_arm";
		expect(heavy.at(arm).y - heavy.hips.y).toBeLessThan(
			light.at(arm).y - light.hips.y,
		);
	}
	const hold = (weight: number) =>
		carrying(built, { ...grips, weight }).middle.y;
	expect(hold(1)).toBeLessThan(hold(0) - 0.02);
});

test("short arms take a heavy load lower through the rise, the pause and the walk", () => {
	const one = people[20]!;
	const light = acting(one.built);
	const empty = { ...grips, weight: 0 };
	for (const [i, fraction] of [
		[2, 0.83],
		[3, 0.45],
		[4, 0.5],
	] as const) {
		const event = one.table.events[i]!;
		const t = event.from + fraction * (event.to - event.from);
		const { now, around } = one.scene(t);
		const { holds } = light(now, t, {
			...around,
			prop: (id) =>
				id === "peach" ? { ...around.prop(id), grips: empty } : around.prop(id),
		});
		expect(one.at(t).holds!.elements[13]).toBeLessThan(
			holds!.elements[13] - 0.01,
		);
	}
});
