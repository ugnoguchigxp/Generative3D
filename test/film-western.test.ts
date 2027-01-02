import { expect, test } from "bun:test";
import { Group, Object3D, Vector3 } from "three";
import { kneeBeat, shoulderBeat, westernBody } from "../film/western/body";
import {
	westernMotion,
	checkCues,
	type WesternCues,
} from "../film/western/motion";
import { westernHandProp, westernSocket } from "../film/western/prop";
import study from "../works/western/study.json";
import { castOf } from "../src/acting";
import { builtOf, handsOn } from "../src/acting/built";
import { dresser } from "../src/people/dress";
import { westernProp } from "../src/people/holster";
import { turnOf } from "../src/people/rig";
import { heldOf, onStage } from "../src/props/made";
import { pistol } from "../src/things/pistol";
import { model } from "./people.fixture";

const cues = {
	ready: [1, 2],
	reveal: [2, 3],
	flourish: [4, 5],
	stow: [6, 7],
	release: [7, 8],
} as const;

test("the hand arrives before the lift and leaves after the prop is seated", () => {
	checkCues(cues, 9);
	expect(westernMotion(0, cues)).toMatchObject({ lifted: 0, contact: 0 });
	expect(westernMotion(2, cues)).toMatchObject({ lifted: 0, contact: 1 });
	expect(westernMotion(3, cues)).toMatchObject({ lifted: 1, contact: 1 });
	expect(westernMotion(4.5, cues)).toMatchObject({
		lifted: 1,
		roll: 0.5,
		rollGrip: 1,
	});
	expect(westernMotion(7, cues)).toMatchObject({ lifted: 0, contact: 1 });
	expect(westernMotion(8, cues)).toMatchObject({ lifted: 0, contact: 0 });
	const before = westernMotion(4.5, cues);
	westernMotion(8, cues);
	expect(westernMotion(4.5, cues)).toEqual(before);
	const { flourish: _, ...plain } = cues;
	checkCues(plain, 9);
	expect(westernMotion(4.5, plain)).toMatchObject({ roll: 0, rollGrip: 0 });
	expect(() => checkCues({ ...cues, stow: [4.5, 6] }, 9)).toThrow(RangeError);
});

test("the flash punctuates the reveal and the flourish closes on the grip before stowing", () => {
	const duel = { ...cues, duel: { flash: 3.05, lower: [3.1, 3.7] as const } };
	checkCues(duel, 9);
	expect(westernMotion(3, duel)).toMatchObject({
		lifted: 1,
		drawPose: 1,
		accent: 0,
	});
	expect(westernMotion(3.05, duel)).toMatchObject({ drawPose: 1, accent: 1 });
	expect(westernMotion(3.7, duel)).toMatchObject({ drawPose: 0, accent: 0 });
	const caught = westernMotion(5, duel);
	expect(caught).toMatchObject({
		roll: 1,
		rollGrip: 0,
		contact: 1,
		stowing: 0,
	});
	expect(Math.abs(caught.wrist)).toBe(0);
	expect(westernMotion(5.06, duel).wrist).toBeLessThan(-0.36);
	expect(westernMotion(7, duel)).toMatchObject({
		lifted: 0,
		roll: 1,
		contact: 1,
		stowing: 1,
	});
	expect(() =>
		checkCues({ ...duel, duel: { ...duel.duel, flash: 2.8 } }, 9),
	).toThrow(RangeError);
});

test("the double turn finishes before the independent fall into the costume socket", () => {
	const quick = { ...cues, turns: 2, toss: 6.42 };
	checkCues(quick, 9);
	expect(westernMotion(4.25, quick).roll).toBeGreaterThan(0.4);
	expect(westernMotion(4.75, quick).roll).toBeLessThan(1.6);
	expect(westernMotion(5, quick)).toMatchObject({ roll: 2, contact: 1 });
	expect(westernMotion(6.4, quick)).toMatchObject({ flight: 0, contact: 1 });
	const inAir = westernMotion(6.6, quick);
	expect(inAir).toMatchObject({ align: 1, contact: 0, lettingGo: 1 });
	expect(inAir.flight).toBeGreaterThan(0.25);
	expect(inAir.flight).toBeLessThan(0.5);
	expect(westernMotion(7, quick)).toMatchObject({
		flight: 1,
		lifted: 0,
		contact: 0,
	});
	expect(() => checkCues({ ...quick, toss: 6 }, 9)).toThrow(RangeError);
});

test("the independent prop seats where the costume prop sits", () => {
	const { rig, dress } = dresser(model);
	const held = heldOf(
		onStage(pistol, { hand: "one", away: true }),
		westernProp,
	);
	for (const asked of Object.values(study.roles)) {
		const filled = dress(
			castOf({
				...asked,
				wear: { ...asked.wear, waist: "holsteredSingleActionArmy" },
			}),
		);
		const rest = new Vector3().fromArray(
			filled.made.joints,
			rig.names.indexOf("hips") * 3,
		);
		const socket = westernSocket(model, asked);
		for (const { name, shape } of held.thing.parts) {
			const sewn = filled.pieces.find(
				(it) => it.name === `holstered-pistol-${name}`,
			)!;
			for (let i = 0; i < shape.position.length; i += 3) {
				const [x, y, z] = new Vector3().fromArray(shape.position, i).toArray();
				const found = new Vector3(...held.placed([x, y, z]))
					.applyMatrix4(socket)
					.add(rest);
				expect(
					found.distanceTo(new Vector3().fromArray(sewn.at, i)),
				).toBeLessThan(0.000001);
			}
		}
	}
});

function costumed(role: keyof typeof study.roles) {
	const { rig, dress } = dresser(model);
	const built = builtOf(rig, dress(castOf(study.roles[role])));
	const idle = built.idle.at(0);
	const actor = new Group();
	actor.position.y = built.lift;
	handsOn.set(actor, built.hands);
	const joints = rig.names.map((name) =>
		Object.assign(new Object3D(), { name }),
	);
	for (const [i, joint] of joints.entries()) {
		const parent = rig.parents[i]!;
		(joints[parent] ?? actor).add(joint);
		joint.position.fromArray(built.joints, 3 * i);
		if (parent < 0) joint.position.add(idle.hips);
		else joint.position.sub(new Vector3().fromArray(built.joints, 3 * parent));
		joint.quaternion.copy(turnOf(idle.turns, joint.name));
	}
	const bases = joints.map((joint) => ({
		position: joint.position.clone(),
		turn: joint.quaternion.clone(),
	}));
	const at = (name: string) =>
		actor.getObjectByName(name)!.getWorldPosition(new Vector3());
	const reset = () => {
		for (const [i, joint] of joints.entries()) {
			joint.position.copy(bases[i]!.position);
			joint.quaternion.copy(bases[i]!.turn);
		}
	};
	return { actor, body: westernBody(built, actor), at, reset };
}

test("the wrist follows the toss without snapping down and back or pulling the elbow up", async () => {
	const { actor, body, at, reset } = costumed("gunman");
	const prop = westernHandProp(model, study.roles.gunman, actor);
	const timing = study.cues as unknown as WesternCues;
	const pose = (t: number) => {
		reset();
		body.brace(t, timing);
		const state = prop.set(westernMotion(t, timing));
		return { hand: at("right_hand"), elbow: at("right_elbow"), state };
	};
	try {
		await prop.ready;
		const start = study.cues.toss;
		let last = pose(start);
		for (let frame = 1; frame <= 18; frame++) {
			const now = pose(start + frame / 30);
			expect(now.hand.distanceTo(last.hand)).toBeLessThan(0.085);
			expect(now.elbow.distanceTo(last.elbow)).toBeLessThan(0.085);
			expect(now.hand.y - last.hand.y).toBeLessThan(0.012);
			last = now;
		}
		reset();
		body.brace(start + 18 / 30, timing);
		expect(last.hand.distanceTo(at("right_hand"))).toBeLessThan(0.001);
		const airborne = pose(start + 2 / 30).state;
		expect(airborne.handGap).toBeGreaterThan(0.1);
		expect(airborne.socket.along).toBeGreaterThan(0.2);
	} finally {
		prop.dispose();
	}
});

test("the knees give immediately and the shoulder lands with the hands still clear", () => {
	const { body, at, reset } = costumed("opponent");
	const height = (name: string) => at(name).y;
	const shoulder = () =>
		Math.min(height("left_shoulder"), height("right_shoulder"));
	const fall = (second: number) => {
		reset();
		body.fall(second);
	};
	fall(0);
	const upright = height("hips");
	const planted = at("left_foot");
	fall(0.1);
	expect(height("hips")).toBeLessThan(upright - 0.2);
	expect(at("left_foot").distanceTo(planted)).toBeLessThan(0.01);
	const forward = at("right_knee").z;
	fall(kneeBeat);
	expect(at("left_foot").distanceTo(planted)).toBeLessThan(0.01);
	const contact = at("right_knee").setY(0);
	expect(contact.z).toBeGreaterThan(forward - 0.05);
	const buckled = height("hips");
	expect(Math.min(height("left_knee"), height("right_knee"))).toBeLessThan(
		0.15,
	);
	expect(shoulder()).toBeGreaterThan(0.65);
	for (let t = kneeBeat; t < shoulderBeat; t += 1 / 60) {
		fall(t);
		expect(height("right_knee")).toBeLessThan(0.18);
		// A low knee can still skid, or the boot can swing through it.
		const knee = at("right_knee").setY(0);
		expect(knee.distanceTo(contact)).toBeLessThan(0.03);
		expect(at("right_foot").z).toBeLessThan(knee.z - 0.28);
		expect(height("right_hand")).toBeGreaterThan(0.18);
	}
	fall(0.36);
	expect(height("hips")).toBeLessThan(buckled - 0.08);
	fall(shoulderBeat);
	const low = Math.min(height("right_arm"), height("left_arm"));
	expect(low).toBeLessThan(0.16);
	expect(Math.min(height("right_elbow"), height("left_elbow"))).toBeGreaterThan(
		low + 0.05,
	);
	expect(Math.min(height("right_hand"), height("left_hand"))).toBeGreaterThan(
		low + 0.12,
	);
	fall(1.15);
	expect(at("right_knee").setY(0).distanceTo(contact)).toBeLessThan(0.03);
	const laid = shoulder();
	expect(laid).toBeLessThan(0.25);
	fall(2.3);
	expect(shoulder()).toBe(laid);
});
