import { expect, test } from "bun:test";
import { SkinnedMesh, Vector3 } from "three";
import { acting } from "../src/acting/act";
import { handAt } from "../src/acting/arms";
import { Bones } from "../src/acting/turns";
import { type Extra, makeCrowd } from "../src/crowd";
import { carryArms, gripsAt } from "../src/crowd/carry";
import { features, members } from "../src/crowd/people";
import { ranks } from "../src/crowd/plan";
import { joints } from "../src/crowd/shape";
import { calledIn } from "../scripts/play/japanese";
import { createMakers } from "../scripts/play/makers";
import { registered } from "../scripts/play/registered";
import type { PersonNow } from "../src/play";
import type { Around } from "../src/player";
import { model } from "./people.fixture";

const ages = ["elder", "middle", "young", "child"] as const;
const cast: Extra[] = ages.flatMap((age, i) =>
	([1, -1] as const).map((sex) => ({ seed: 51 + 2 * i + sex, age, sex })),
);
const at = (group: ReturnType<typeof makeCrowd>, i: number, joint: string) =>
	new Vector3().setFromMatrixPosition(
		group.object.skeleton.bones[i * joints.length + joints.indexOf(joint)]!
			.matrixWorld,
	);

test("chess has one opponent on each side of every board, and none once games are over", () => {
	const tables = createMakers(model).props.chessrows!;
	const empty = tables({ seats: "seats-empty" });
	const full = tables({ seats: "seats-taken" });
	try {
		expect(
			empty.object.children.some((it) => it instanceof SkinnedMesh),
		).toBeFalse();
		const players = full.object.children.find(
			(it) => it instanceof SkinnedMesh,
		)!;
		const { skeleton } = players;
		expect(skeleton.bones.length).toBe(60 * joints.length);
		const hips = (i: number) =>
			new Vector3().setFromMatrixPosition(
				skeleton.bones[i * joints.length]!.matrixWorld,
			);
		for (let i = 0; i < 60; i += 2) {
			const a = hips(i),
				b = hips(i + 1);
			const x = [-3.4, -2.38, -1.36, 1.36, 2.38, 3.4][(i / 2) % 6]!;
			const z = (Math.floor(i / 12) - 2) * 1.72;
			// Hips rest a little behind the centre of each seat.
			for (const [hip, offset] of [
				[a, -0.6],
				[b, 0.6],
			] as const) {
				expect(Math.abs(hip.x - x)).toBeLessThan(0.03);
				expect(Math.abs(hip.z - (z + offset))).toBeLessThan(0.04);
				expect(hip.y + full.lies).toBeGreaterThan(0.45);
			}
		}
		const draw = (t: number) => {
			full.runs!(-Infinity, t);
			skeleton.update();
			return skeleton.boneMatrices!.slice();
		};
		const a = draw(1);
		expect(a.every(Number.isFinite)).toBeTrue();
		expect(draw(3)).not.toEqual(a);
		expect(draw(1)).toEqual(a);
	} finally {
		empty.dispose();
		full.dispose();
	}
});

test("the same watchers keep their places when they applaud, including a partial last row", () => {
	const places = { seed: 728, count: 11, columns: 6, age: "child" };
	const plan = registered.props.onlookers!;
	const labels = calledIn("onlookers");
	for (const [key, value] of Object.entries(plan.values!)) {
		expect(labels.valueOf(key)).not.toMatch(/[a-z]/);
		if ("of" in value)
			for (const word of value.of)
				expect(labels.wordOf(key, word)).not.toMatch(/[a-z]/);
	}
	const [w, h, d] = plan.room!(places).size;
	const asked = { ...places, facing: "right" };
	expect(plan.room!(asked).size).toEqual([d, h, w]);
	const make = createMakers(model).props.onlookers!;
	const a = make(asked),
		b = make({ ...asked, does: "clap" });
	try {
		const shadows = a.bulks(0);
		expect(shadows.length).toBe(11);
		expect(shadows).toEqual(b.bulks(0));
		expect(shadows.filter(({ from }) => from[0] > 0).length).toBe(6);
		for (const {
			from: [x, , z],
		} of shadows) {
			expect(Math.abs(x)).toBeLessThan(d / 2);
			expect(Math.abs(z)).toBeLessThan(w / 2);
		}
		expect(a.lies).toBe(h / 2);
	} finally {
		a.dispose();
		b.dispose();
	}
});

test("one skin for eight builds, with local weights, reproducible clothes and hair", () => {
	const all = Array.from({ length: 65 }, (_, i) => ({
		...cast[i % 8]!,
		seed: i,
	}));
	const people = members(model, all);
	expect(new Set(people.map((p) => p.built)).size).toBe(8);
	expect(new Set(people.map((p) => p.look.outfit)).size).toBeGreaterThan(3);
	expect(new Set(people.map((p) => p.look.cut)).size).toBe(6);
	expect(people[0]!.look).toEqual(features(all[0]!));
	const group = makeCrowd(model, all);
	try {
		const { geometry, material, skeleton } = group.object;
		expect(skeleton.bones.length).toBe(65 * joints.length);
		expect(geometry.groups.length).toBe(0);
		expect(material.map).toBeNull();
		expect(geometry.index!.count / 3).toBeLessThan(800 * 65);
		const weights = geometry.getAttribute("skinWeight");
		const indices = geometry.getAttribute("skinIndex");
		for (let i = 0; i < weights.count; i++) {
			const a = Math.floor(indices.getX(i) / joints.length);
			const b = Math.floor(indices.getY(i) / joints.length);
			if (a !== b || a >= 65 || weights.getX(i) + weights.getY(i) !== 1)
				throw Error("Invalid influences at " + i);
		}
		expect(group.body(6).tall!).toBeLessThan(group.body(4).tall! * 0.8);
		expect(group.body(7).speed).toBeLessThan(group.body(5).speed);
	} finally {
		group.dispose();
	}
});

test("the audience uses the actor's joint positions, including the hand above the head", () => {
	const who = [cast[2]!];
	const { built } = members(model, who)[0]!;
	const group = makeCrowd(model, who);
	const now: PersonNow = {
		at: [-1, 2],
		yaw: 0.7,
		gesture: { how: "raise-hand", since: 1.5, long: 3 },
	};
	const stage = {
		groundAt: () => 0.35,
		feels: () => undefined,
	} as unknown as Around;
	try {
		group.pose(0, now, 1.5, stage);
		const { stance, root } = acting(built)(now, 1.5, stage);
		const bones = new Bones(built, stance);
		for (const joint of joints) {
			const expected = bones.at(joint).applyMatrix4(root);
			expect(at(group, 0, joint).distanceTo(expected)).toBeLessThan(1e-6);
		}
		expect(
			Math.max(at(group, 0, "left_hand").y, at(group, 0, "right_hand").y),
		).toBeGreaterThan(at(group, 0, "head").y);
	} finally {
		group.dispose();
	}
});

test("a seated loop is solved once per build, with separate seats and repeatable seeks", () => {
	const group = makeCrowd(model, [
		cast[4]!,
		{ ...cast[4]!, seed: 21 },
		cast[7]!,
	]);
	const sit = (t: number): PersonNow => ({
		at: [0, 0.29],
		yaw: 0,
		sits: {
			kind: "chair",
			on: "bench",
			high: 0.44,
			back: 0.29,
			how: 1,
			drawn: 0,
			draws: 0,
		},
		gesture: { how: "clap", since: t, long: 3 },
	});
	let count = 0;
	const play = group.cycle(3, 12, (t) => {
		count++;
		return sit(t);
	});
	try {
		const { skeleton } = group.object;
		const draw = (t: number) => {
			play(0, [0, 0, 0], 0, t);
			play(1, [1, 0.36, 0], 0, t);
			play(2, [2, 0, 0], 0.17, t + 0.25);
			skeleton.update();
			return skeleton.boneMatrices!.slice();
		};
		const frame = draw(1.125);
		expect(frame.every(Number.isFinite)).toBeTrue();
		expect(
			at(group, 1, "left_hand")
				.sub(at(group, 0, "left_hand"))
				.distanceTo(new Vector3(1, 0.36, 0)),
		).toBeLessThan(1e-6);
		expect(draw(2.5)).not.toEqual(frame);
		expect(draw(-1.875)).toEqual(frame);
		expect(draw(1.125)).toEqual(frame);
		expect(count).toBe(2 * 12);
		draw(1.5);
		const hand = at(group, 0, "left_hand");
		group.pose(0, sit(1.5), 1.5);
		expect(hand.distanceTo(at(group, 0, "left_hand"))).toBeLessThan(1e-6);
	} finally {
		group.dispose();
	}
});

test("the wooden tiers stay empty until the player seats the audience, and laughter waits for its cue", () => {
	const seats = createMakers(model).props.tierseats!;
	const empty = seats({ who: "nobody" });
	const town = seats({ who: "town" });
	const quiet = seats({ who: "hushed" });
	try {
		expect(
			empty.object.children.some((it) => it instanceof SkinnedMesh),
		).toBeFalse();
		const pose = (hall: typeof town, since: number) => {
			hall.runs!(since, 2);
			const { skeleton } = hall.object.children.find(
				(it) => it instanceof SkinnedMesh,
			)!;
			expect(skeleton.bones).toHaveLength(24 * joints.length);
			skeleton.update();
			return skeleton.boneMatrices!.slice();
		};
		const before = pose(quiet, -Infinity);
		expect(pose(town, -1)).toEqual(before);
		expect(pose(town, 1)).not.toEqual(before);
		expect(pose(town, -1)).toEqual(before);
	} finally {
		empty.dispose();
		town.dispose();
		quiet.dispose();
	}
});

test("the same fifteen people remain under the roof when the other sixty-five leave the square", () => {
	const hall = createMakers(model).props.stoa!;
	const crowd = hall({ with: "crowd" }),
		few = hall({ with: "few" }),
		empty = hall({ with: "nobody" });
	try {
		expect(
			empty.object.children.some((it) => it instanceof SkinnedMesh),
		).toBeFalse();
		const pose = (place: typeof crowd, count: number) => {
			place.runs!(-Infinity, 1.23);
			const { skeleton } = place.object.children.find(
				(it) => it instanceof SkinnedMesh,
			)!;
			expect(skeleton.bones).toHaveLength(count * joints.length);
			skeleton.update();
			expect(skeleton.boneMatrices!.every(Number.isFinite)).toBeTrue();
			return skeleton.boneMatrices!.slice();
		};
		const first = pose(few, 15);
		expect(pose(crowd, 80).slice(0, first.length)).toEqual(first);
	} finally {
		crowd.dispose();
		few.dispose();
		empty.dispose();
	}
});

test("each march draws only the soldiers on that field and seeks back through a turn or a run", () => {
	const make = createMakers(model).props.ranks!;
	for (const [does, count] of Object.entries({
		meet: 34,
		chase: 34,
		"turns-round": 34,
		rout: 30,
		past: 30,
		helped: 14,
		alone: 14,
		gallop: 14,
		shoot: 14,
		"under-fire": 28,
	})) {
		const prop = make({ does });
		try {
			const { skeleton } = prop.object.children.find(
				(it) => it instanceof SkinnedMesh,
			)!;
			expect(skeleton.bones).toHaveLength(count * joints.length);
			const draw = (t: number) => {
				prop.runs!(t);
				skeleton.update();
				expect(skeleton.boneMatrices!.every(Number.isFinite)).toBeTrue();
				return skeleton.boneMatrices!.slice();
			};
			const start = draw(-Infinity);
			expect(draw(0)).toEqual(start);
			const mid = draw(3.65);
			if (does === "chase")
				expect(skeleton.bones[0]!.matrixWorld.elements[12]).toBeGreaterThan(10);
			if (does === "alone")
				expect(skeleton.bones[0]!.matrixWorld.elements[12]).toBeCloseTo(
					7.15,
					0,
				);
			draw(Infinity);
			expect(draw(3.65)).toEqual(mid);
			expect(draw(-1)).toEqual(start);
		} finally {
			prop.dispose();
		}
	}
});

const equipment = ranks.values.era.of;

test("each era also dresses a single soldier and fits the crowd budget", () => {
	const soldier = (kit: Extra) => {
		const cast = makeCrowd(model, [kit]);
		try {
			const { geometry } = cast.object;
			expect(geometry.index!.count / 3).toBeLessThan(1150);
			return geometry.getAttribute("position").array;
		} finally {
			cast.dispose();
		}
	};
	const shapes = new Map(
		equipment.map((equipment) => [equipment, soldier({ seed: 24, equipment })]),
	);
	expect(shapes.get("greek")).toEqual(
		soldier({
			seed: 24,
			equipment: "bronze",
			coat: "#8d433b",
			age: "young",
			sex: 1,
			hair: "crop",
			outfit: "tunic",
		}),
	);
	expect(shapes.get("viking")).toEqual(
		soldier({ seed: 24, equipment: "viking", outfit: "viking" }),
	);
	expect(shapes.get("viking")).not.toEqual(shapes.get("greek"));
	expect(shapes.get("continental")).not.toEqual(shapes.get("line-infantry"));
	expect(shapes.get("ww1-german")).not.toEqual(shapes.get("ww1"));
});

test("both hands reach the bow and arrow or the pole, with the elbow clear of the armour", () => {
	const { built } = members(model, [{ seed: 24, equipment: "ashigaru" }])[0]!;
	for (const carry of ["bow", "pole"] as const) {
		for (const gait of [built.walk, built.run]) {
			for (const phase of [0, 0.25, 0.5, 0.75]) {
				const bones = new Bones(built, gait.at(phase * gait.seconds));
				carryArms(built, bones, carry);
				const grips = gripsAt(bones.rest("hips").y, carry);
				for (const side of ["left", "right"] as const) {
					const mark = bones.carried("spine_3", grips[side]);
					expect(handAt(bones, built, side).palm.distanceTo(mark)).toBeLessThan(
						0.025,
					);
				}
				if (carry === "pole") {
					const elbow = bones
						.at("left_elbow")
						.sub(bones.at("spine_3"))
						.applyQuaternion(bones.turn("spine_3").invert());
					expect(elbow.z).toBeGreaterThan(0.19);
				}
			}
		}
	}
});

test("infantry changes period without changing the march, the mark or the number of meshes", () => {
	const make = createMakers(model).props.ranks!;
	const labels = calledIn("ranks");
	expect(labels.valueOf("era")).toBe("時代");
	const advance = (era?: string) => {
		const prop = make({ does: "chase", ...(era && { era }) });
		try {
			expect(prop.object.children.length).toBe(1);
			const mesh = prop.object.children[0]!;
			if (!(mesh instanceof SkinnedMesh)) throw Error("Missing soldiers");
			expect(mesh.skeleton.bones.length).toBe(34 * joints.length);
			expect(mesh.geometry.groups.length).toBe(0);
			expect(mesh.geometry.index!.count / 3).toBeLessThan(34 * 1150);
			const hips = () => {
				const bone = mesh.skeleton.bones[0]!;
				return new Vector3().setFromMatrixPosition(bone.matrixWorld);
			};
			prop.runs!(2.67);
			const moving = hips();
			const hand = mesh.skeleton.bones[joints.indexOf("left_hand")]!;
			const pose = hand.matrixWorld.clone();
			prop.runs!(5.2);
			expect(hips().x).toBeGreaterThan(moving.x);
			prop.runs!(2.67);
			expect(pose.equals(hand.matrixWorld)).toBeTrue();
			const colors = mesh.geometry.getAttribute("color");
			const skin = mesh.geometry.getAttribute("skinIndex");
			let other = 0;
			while (other < skin.count && skin.getX(other) < 14 * joints.length)
				other++;
			expect(other).toBeLessThan(skin.count);
			const color = (i: number) => [
				colors.getX(i),
				colors.getY(i),
				colors.getZ(i),
			];
			expect(color(other)).not.toEqual(color(0));
			return {
				moving,
				first: { colour: color(0), vertices: other / 14 },
				second: { colour: color(other), vertices: (skin.count - other) / 20 },
			};
		} finally {
			prop.dispose();
		}
	};
	const greek = advance();
	const coats = new Set<string>();
	const armies = new Map<string, ReturnType<typeof advance>>();
	for (const era of equipment) {
		expect(labels.wordOf("era", era)).not.toMatch(/[a-z]/);
		const result = advance(era);
		if (era === "greek") expect(result).toEqual(greek);
		expect(result.moving.distanceTo(greek.moving)).toBeLessThan(1e-6);
		coats.add(result.first.colour.join(","));
		armies.set(era, result);
	}
	expect(coats.size).toBe(equipment.length);
	expect(armies.get("continental")!.second).toEqual(
		armies.get("line-infantry")!.first,
	);
	expect(armies.get("ww1-german")!.second).toEqual(armies.get("ww1")!.first);
});

test("a mixed crowd shares motions only for matching grips, including bare hands", () => {
	const people: Extra[] = [
		...equipment.map((equipment, seed) => ({ equipment, seed })),
		{ seed: 5, sex: 1, age: "young" },
	];
	const cast = makeCrowd(model, people);
	try {
		const stance: PersonNow = { at: [0, 0], yaw: 0 };
		let samples = 0;
		const cycle = cast.cycle(8, 8, () => {
			samples++;
			return stance;
		});
		const palms = people.map((_, i) => {
			cycle(i, [0, 0, 0], 0, 2);
			const left = at(cast, i, "left_hand"),
				right = at(cast, i, "right_hand");
			cast.pose(i, stance, 2);
			expect(at(cast, i, "left_hand").distanceTo(left)).toBeLessThan(1e-6);
			expect(at(cast, i, "right_hand").distanceTo(right)).toBeLessThan(1e-6);
			return left;
		});
		expect(samples).toBe(7 * 8);
		const palm = (kit: (typeof equipment)[number]) =>
			palms[equipment.indexOf(kit)]!;
		expect(palm("greek")).toEqual(palm("roman"));
		expect(palm("viking")).toEqual(palm("greek"));
		expect(palm("roman")).toEqual(palm("medieval"));
		expect(palm("islamic")).toEqual(palm("roman"));
		expect(palm("mongol")).toEqual(palm("scythian"));
		expect(palm("ashigaru")).toEqual(palm("ancient-china"));
		expect(palm("qing")).toEqual(palm("ashigaru"));
		expect(palm("line-infantry")).toEqual(palm("napoleonic"));
		expect(palm("continental")).toEqual(palm("line-infantry"));
		expect(palm("russian")).toEqual(palm("ww1"));
		expect(palm("ww1-german")).toEqual(palm("ww1"));
		expect(palm("ww1").y).toBeGreaterThan(palm("modern").y + 0.1);
		expect(palm("modern").y).toBeGreaterThan(palms.at(-1)!.y + 0.15);
	} finally {
		cast.dispose();
	}
});
