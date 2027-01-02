import { Vector3 } from "three";
import type { PersonNow } from "../play";
import { arm, laid } from "./arms";
import type { Built } from "./built";
import { stood } from "./legs";
import { ridingTargets, sides } from "../people";
import { about, all, type Bones, both, clamp, X, Y, Z } from "./turns";

/** The horse carries the saddle. The rider follows it with a slight delay at
 * the hips, letting the knees flex while the soles remain in the irons.
 * Work in the horse's frame, before eyes and neck turn towards their mark. */
export function mounted(
	bones: Bones,
	built: Built,
	ride: NonNullable<PersonNow["rides"]>,
) {
	const saddle = new Vector3(...ride.seat);
	saddle.y -= built.lift;
	const { leg, arm: span } = built,
		pace = clamp(ride.pace);
	const { hips, lean, roll, tip, tread, palm } = ridingTargets(
		leg,
		span,
		saddle,
		ride.width,
		ride.phase,
		pace,
		ride,
	);
	bones.hips.copy(hips).sub(bones.rest("hips"));
	bones.face("hips", all(about(Z, roll), about(X, lean * 0.53 - 5)));
	// Distribute forward inclination over the lumbar and thoracic spine.
	bones.turns.set("spine_1", about(X, 7 + lean * 0.16));
	bones.turns.set(
		"spine_2",
		all(about(Z, -roll * 0.7), about(X, 5 + lean * 0.19)),
	);
	bones.turns.set("spine_3", about(X, 1 + lean * 0.12));
	const feet = both((side, g) => {
		const foot = built.feet[side];
		const turn = all(about(Y, g * 8), about(X, tip));
		const toe = foot.ball.clone().setY(-foot.high).applyQuaternion(turn);
		return { ankle: tread(g).sub(toe), turn, toes: 0, down: false };
	});
	stood(bones, built, feet, { deep: 1, open: 16, pitch: lean * 0.53 });
	for (const { side, g } of sides) {
		const pull = clamp(ride[side] ?? 0);
		const into = new Vector3(-g, -0.19, -0.045).normalize();
		const along = new Vector3(0, -0.18 + 0.35 * pull, 1).normalize();
		const solved = arm(
			bones,
			built,
			side,
			{ palm: palm(side, g), into, along, about: 0.019 },
			{ along, firm: 1, aside: 8, low: 1.7, curl: 0.96, spread: 0.16 },
		);
		laid(bones, solved.turns, 1);
	}
}
