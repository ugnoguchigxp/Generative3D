/** Weight on planted feet and the shared knee-first collapse, applied to the already posed cast. */
import { Vector3, type Object3D } from "three";
import type { Built } from "../../src/acting/built";
import { between, endOver, lowest, put, raised } from "../../src/acting/keys";
import { stood } from "../../src/acting/legs";
import { hangs, lain } from "../../src/acting/lying";
import { about, Bones, both, X, Y, Z } from "../../src/acting/turns";
import { smooth } from "../../src/algorithms/vector";
import { trajectory } from "../animation";
import type { WesternCues } from "./motion";

export const kneeBeat = 0.19;
export const shoulderBeat = 0.51;
const stillAt = 0.83;
const drop = trajectory([
	[0, 0, 0.45],
	[0.52, 0.5, 1.35],
	[1, 1, 0.64],
]);

export function westernBody(built: Built, actor: Object3D) {
	const hips = actor.getObjectByName("hips")!;
	const joints = built.rig.names.flatMap((name) => {
		const bone = actor.getObjectByName(name);
		return bone ? [[name, bone] as const] : [];
	});
	const base = new Vector3().fromArray(
		built.joints,
		built.rig.names.indexOf("hips") * 3,
	);
	const floor = () => -built.lift;
	function restBoot(bones: Bones, side: "left" | "right") {
		const name = `${side}_foot`;
		const boot = bones.at(name);
		boot.y -= endOver(bones, built, [side, "leg"], floor);
		put(bones, side, "leg", boot, bones.turn(name));
	}
	function onTheGround(land: boolean, contact: Bones) {
		const bones = new Bones(built, built.idle.at(0));
		lain(
			bones,
			built,
			{
				hips: { ahead: 0 },
				pitch: land ? 8 : 14,
				roll: -75,
				bend: land ? 4 : 10,
				head: land ? 9 : 14,
				looks: land ? -8 : 5,
				legs: {
					left: { thigh: 40, shin: -29, toes: 44, out: -12 },
					right: { thigh: 55, shin: -82, toes: 86, out: -5 },
				},
			},
			floor,
		);
		bones.add("spine_1", about(Z, 15).multiply(about(Y, -19)));
		bones.add("spine_2", about(Y, -17));
		bones.add("spine_3", about(Y, land ? -8 : -21));
		bones.add("neck", about(Z, land ? -5 : 11).multiply(about(Y, 26)));
		// These arm directions are in stage space, after the torso has turned.
		// The lower elbow trails the shoulder and the wrists drop after contact.
		hangs(bones, "right", { fore: land ? 107 : 82, bend: 8, out: -28 });
		hangs(bones, "left", {
			fore: land ? 58 : 18,
			bend: land ? 37 : 20,
			out: 27,
		});
		bones.face(
			"left_arm",
			about(Y, land ? 29 : 40).multiply(bones.turn("left_arm")),
		);
		bones.face(
			"right_arm",
			about(Y, land ? 26 : 46).multiply(bones.turn("right_arm")),
		);
		bones.face("hips", about(Y, 13).multiply(bones.turn("hips")));

		bones.hips.y -= lowest(bones, built, floor);
		restBoot(bones, "left");
		raised(bones, built, floor);
		// Place the grounded pose by the knee, independently of the actor's proportions.
		const delta = contact.at("right_knee").sub(bones.at("right_knee"));
		bones.hips.add(delta.setY(0));
		return bones;
	}
	// The right heel lifts and the shin folds behind the knee. The other
	// boot still bears weight until the right knee takes it.
	function kneeling() {
		const kneel = new Bones(built, built.idle.at(0));
		lain(
			kneel,
			built,
			{
				hips: { ahead: 0.214, aside: -0.081 },
				pitch: 12,
				roll: -7,
				bend: 14,
				head: 6,
				legs: {
					left: { thigh: 59, shin: -39, toes: 0, out: 9 },
					right: { thigh: 19, shin: -105, toes: 77, out: 4 },
				},
			},
			floor,
		);
		kneel.hips.y += 0.075 - built.lift - kneel.at("right_knee").y;
		restBoot(kneel, "right");
		hangs(kneel, "right", { fore: -19, bend: 18, out: 23 });
		hangs(kneel, "left", { fore: 22, bend: 32, out: 26 });
		return kneel;
	}
	let contact: Bones | undefined;
	let impact: Bones | undefined;
	let rest: Bones | undefined;
	const read = () =>
		new Bones(built, {
			hips: hips.position.clone().sub(base),
			turns: new Map(joints.map(([name, joint]) => [name, joint.quaternion])),
		});
	const write = (bones: Bones) => {
		hips.position.copy(base).add(bones.hips);
		for (const [name, joint] of joints) {
			if (!name.endsWith("_eye")) joint.quaternion.copy(bones.own(name));
		}
		actor.updateMatrixWorld(true);
	};
	return {
		reel(since: number) {
			const bones = read();
			const recoil = smooth(0, 0.074, since) - smooth(0.08, 0.37, since);
			const lag = smooth(0.04, 0.14, since) - smooth(0.15, 0.49, since);
			const sink = smooth(0.12, 0.74, since);
			bones.add("spine_1", about(Z, -6 * recoil + 7 * sink));
			bones.add("spine_2", about(X, -15 * recoil + 8 * sink));
			bones.add("spine_3", about(Y, -12 * recoil + 5 * sink));
			bones.add("neck", about(X, -9 * lag + 8 * sink));
			bones.add("left_arm", about(Z, 12 * lag + 6 * sink));
			bones.add("left_elbow", about(X, -13 * lag));
			bones.add("right_arm", about(X, 17 * lag + 5 * sink));
			write(bones);
		},
		brace(
			time: number,
			{ ready, reveal, duel, flourish, stow, release }: WesternCues,
		) {
			if (!duel) return;
			const down = time - duel.flash;
			const watch =
				smooth(ready[0] - 1.25, ready[0] - 0.72, time) *
				(1 - smooth(ready[0], reveal[1], time));
			const load =
				smooth(ready[0] - 0.17, reveal[0] + 0.04, time) *
				(1 - smooth(duel.flash + 0.12, duel.lower[1], time));
			const turn =
				smooth(ready[0], reveal[1], time) *
				(1 - smooth(duel.flash + 0.21, duel.lower[1], time));
			const pulse = smooth(0, 0.047, down) - smooth(0.05, 0.225, down);
			const lift = flourish
				? smooth(flourish[0] - 0.31, flourish[0] + 0.16, time) *
					(1 - smooth(flourish[1] - 0.12, stow[1], time))
				: 0;
			const relax = smooth(stow[0], release[1] + 0.14, time);
			const shift = smooth(release[1] + 0.31, release[1] + 1.25, time);
			const bones = read();
			const feet = both((side) => ({
				ankle: bones.at(`${side}_foot`),
				turn: bones.turn(`${side}_foot`),
				toes: 0,
				down: true,
			}));
			bones.hips.x +=
				0.053 * load - 0.035 * lift + 0.046 * relax - 0.061 * shift;
			bones.hips.y -= 0.071 * load + 0.012 * pulse + 0.02 * (lift + relax);
			bones.hips.z += 0.039 * load - 0.026 * pulse - 0.025 * relax;
			bones.add("hips", about(Y, -8 * load + 5 * lift - 4 * relax));
			bones.add("spine_1", about(X, 8 * load - 8 * pulse - 3 * relax));
			bones.add(
				"spine_2",
				about(Y, 14 * turn - 5 * pulse - 8 * lift + 7 * shift),
			);
			bones.add("spine_3", about(Z, -6 * turn + 4 * pulse + 5 * lift));
			bones.add(
				"neck",
				about(X, 4 * watch - 5 * load + 3 * pulse + 4 * relax - 5 * shift),
			);
			bones.add("head", about(Y, 8 * load - 12 * turn + 4 * lift - 6 * shift));
			// The unoccupied arm counterbalances the quick turn, then hangs loose.
			bones.add("left_arm", about(Z, 16 * turn + 5 * pulse + 7 * lift));
			bones.add("left_arm", about(X, 13 * turn - 7 * lift));
			bones.add("left_elbow", about(X, -21 * load + 8 * turn - 9 * lift));
			stood(bones, built, feet, {
				deep: load * 0.24,
				open: 8 * load,
				pitch: 8 * load,
			});
			write(bones);
		},
		fall(since: number) {
			if (since <= 0) return;
			contact ??= kneeling();
			impact ??= onTheGround(true, contact);
			if (since >= shoulderBeat) {
				rest ??= onTheGround(false, contact);
				if (since >= stillAt) return write(rest);
				const settles = smooth(shoulderBeat, stillAt, since);
				const ground = between(built, impact, rest, settles);
				// The head follows the shoulder. Loose wrists arrive after the chest.
				const after = since - shoulderBeat;
				ground.add(
					"neck",
					about(X, -7 * Math.sin(Math.PI * smooth(0, 0.155, after))),
				);
				ground.hips.y -= lowest(ground, built, floor);
				return write(raised(ground, built, floor));
			}
			const bones = read();
			const knee = new Bones(built, contact.stance());
			put(knee, "left", "leg", bones.at("left_foot"), bones.turn("left_foot"));
			if (since <= kneeBeat) {
				const t = drop(since / kneeBeat);
				const down = between(built, bones, knee, t, { legs: { left: 0 } });
				const boot = bones.at("right_foot").lerp(knee.at("right_foot"), t);
				boot.z -= 0.045 * Math.sin(Math.PI * t) ** 2;
				put(down, "right", "leg", boot, down.turn("right_foot"));
				down.add("neck", about(X, -12 * Math.sin(Math.PI * t)));
				return write(raised(down, built, floor, undefined, ["leg"]));
			}
			const u = (since - kneeBeat) / (shoulderBeat - kneeBeat);
			const tips = u * (0.57 + 0.43 * u);
			const hits = between(built, knee, impact, tips);
			const fold = 1 - (1 - u) ** 2 * (1 + 1.12 * u);
			for (const joint of ["right_leg", "right_knee", "right_foot"]) {
				hits.face(joint, knee.turn(joint).slerp(impact.turn(joint), fold));
			}
			// Pivot about the knee on the street. Lower the hip to the outside
			// of that knee, with the shoulder and head following it down.
			const pivot = knee.at("right_knee").lerp(impact.at("right_knee"), tips);
			hits.hips.add(pivot.sub(hits.at("right_knee")));
			put(
				hits,
				"left",
				"leg",
				knee.at("left_foot").lerp(impact.at("left_foot"), tips),
				knee.turn("left_foot").slerp(impact.turn("left_foot"), tips),
			);
			const lean = Math.sin(Math.PI * u);
			hits.add("spine_2", about(Z, 12 * lean));
			hits.add("neck", about(X, 12 * lean));
			hits.add("right_arm", about(Z, 14 * lean));
			hits.face(
				"right_elbow",
				about(X, -24 * lean).multiply(hits.turn("right_elbow")),
			);
			hits.hips.y -= Math.min(0, lowest(hits, built, floor));
			write(raised(hits, built, floor, undefined, ["leg"]));
		},
	};
}
