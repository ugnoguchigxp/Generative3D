/** Sample the common manual of arms once per build. The firing and reaction clocks are individual. */
import { Matrix4, Quaternion, Vector3 } from "three";
import { about, Bones, X, Y, Z } from "../../src/acting/turns";
import { arm, laid } from "../../src/acting/arms";
import { smooth } from "../../src/algorithms/vector";
import { makeCrowd } from "../../src/crowd";
import type { Model } from "../../src/people/model";
import { topple } from "../battle/fall";
import { between, put } from "../../src/acting/keys";
import { close, signal, type Close } from "./close";
import { loading, supported } from "./loading";
import { weight } from "../battle/weight";
import { pulse } from "../battle/drill";
import type { Place } from "../battle/exchange";
import { at, type Soldier, type Score } from "./orders";

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const muzzle = (m: Matrix4) => v(0, 0.038, 1.087).applyMatrix4(m);

function orderTime(p: Soldier, t: number) {
	const cue = p.commands?.find((n) => t >= n - 0.97 && t < n + 0.91);
	return cue === undefined ? -0.97 : t - cue;
}
export function swordAngle(p: Soldier, t: number) {
	return signal(orderTime(p, t)).pitch;
}
export function company(
	model: Model,
	score: Score,
	soldiers: Soldier[],
	seed: number,
) {
	const crowd = makeCrowd(
		model,
		soldiers.map((p, i) => ({
			seed: seed + 13 * i,
			age: "young",
			sex: 1,
			outfit: "uniform",
			coat: score.units[p.unit]!.coat,
			bottom: "#d9ceaf",
			hair: i % 4 ? "crop" : "part",
			skin: 0.226 + p.phase * 0.235,
		})),
	);
	const built = crowd.builtOf(0),
		walk = built.walk;
	const falls = {
		knees: topple(built, "knees"),
		twist: topple(built, "twist"),
	};
	type Mode =
		| Close
		| "order"
		| "lead"
		| "rally"
		| "dress"
		| "march"
		| "charge"
		| "sprint"
		| "flee"
		| "load"
		| "lunge"
		| "parry"
		| "trip"
		| "lower"
		| "fire"
		| "start"
		| "knees"
		| "twist";
	function clip(mode: Mode) {
		const fast =
			mode === "sprint" ||
			mode === "flee" ||
			mode === "bound" ||
			mode === "rally";
		const moving =
			mode === "march" ||
			mode === "charge" ||
			mode === "press" ||
			mode === "lead" ||
			fast;
		const combat =
			mode === "press" ||
			mode === "bound" ||
			mode === "guard" ||
			mode === "thrust" ||
			mode === "butt" ||
			mode === "wide" ||
			mode === "beat" ||
			mode === "reel";
		const gait = fast ? built.run : walk;
		const span = moving
			? gait.seconds
			: mode === "fire"
				? 3.2
				: mode === "load"
					? 1.04
					: 2;

		return crowd.cycle(
			span,
			combat && !moving
				? 96
				: moving
					? 32
					: mode === "load"
						? 260
						: mode === "fire"
							? 96
							: 60,
			() => ({ at: [0, 0], yaw: 0 }),
			{},
			(_, actor, t) => {
				const { bones } = actor;
				const d = t - 1.6;
				const load = mode === "load" ? loading(t) : undefined;
				const lunging = mode === "lunge",
					receiving = mode === "parry";
				const hit = lunging
					? smooth(0.056, 0.303, t) * (1 - smooth(0.413, 0.85, t))
					: 0;
				const braceUp = receiving ? smooth(0.02, 0.58, t) : 0;
				const level =
					mode === "fire"
						? smooth(-1.47, -0.49, d) * (1 - smooth(0.39, 1.24, d))
						: 0;
				const brace = lunging
					? 0.82 + 0.18 * hit
					: receiving
						? braceUp
						: mode === "fire"
							? smooth(-1.58, -1.05, d) * (1 - smooth(0.76, 1.46, d))
							: 0;
				const kick = mode === "fire" ? pulse(d - 0.094, 0.095, 0.348) : 0;
				const flinch = mode === "start" ? pulse(t - 0.173, 0.17, 0.54) : 0;
				const movingLow =
					mode === "sprint" || lunging
						? 1
						: mode === "flee"
							? 0.35
							: mode === "charge"
								? 1
								: mode === "lower"
									? smooth(0, 0.58, t)
									: 0;
				const fall = mode === "knees" || mode === "twist" || mode === "trip";
				const hurt = fall ? pulse(t - 0.223, 0.123, 0.34) : 0;
				let pose = moving ? new Bones(built, gait.at(t)) : bones;
				if (fast) {
					for (const side of ["left", "right"] as const) {
						const foot = side + "_foot",
							pos = pose.at(foot);
						pos.z *= 1.27;
						put(pose, side, "leg", pos, pose.turn(foot));
					}
				}
				if (!moving)
					weight(
						pose,
						built,
						brace,
						{
							ready: 1,
							front: 0,
							back: 0,
							drive: level * 0.39 + hit * 0.98,
							load: lunging ? 0.42 * (1 - hit) : 0,
							brace: 0.75,
							yielding: kick * 0.7,
							stamp: 0,
						},
						0,
					);
				pose.add(
					"spine_1",
					about(
						X,
						(fast ? 10 : 3 * Number(moving)) +
							(load ? 6 * load.work - 5 * load.press : 0) +
							5 * movingLow +
							4 * level -
							8 * kick +
							10 * flinch -
							13 * hurt,
					),
				);
				pose.add(
					"spine_2",
					about(Y, -31 * brace - 16 * movingLow + hurt * 16 + hit * 24),
				);
				pose.add("spine_3", about(Z, 5 * level - 7 * flinch));
				pose.add("neck", about(Y, 30 * brace + 12 * movingLow - hit * 23));
				pose.add(
					"neck",
					about(
						X,
						9 * level +
							9 * flinch +
							7 * kick +
							(load ? 21 * load.work - 16 * load.upright : 0) -
							(fast ? 9 : 0),
					),
				);
				pose.add("head", about(Z, 13 * level));
				// Sweep the barrel out as it leaves the shoulder, then plant the butt before the flash.
				const carry = pose.at("spine_3").add(v(-0.177, -0.16, 0.267));
				const shoulder = pose.at("right_arm");
				const cheek = v(
					-0.107,
					shoulder.y + 0.094 + 0.025 * kick,
					0.31 - 0.053 * kick,
				);
				const reach = carry.lerp(cheek, level);
				reach.z += 0.13 * Math.sin(Math.PI * level);
				reach.y += 0.043 * movingLow - 0.052 * flinch;
				const pitch =
					1.26 * (1 - level) + 0.132 * kick - 0.19 * flinch - 0.99 * movingLow;
				const axis = v(
					0.36 * (1 - level) - 0.22 * movingLow,
					Math.sin(pitch),
					Math.cos(pitch),
				).normalize();
				const command =
					mode === "order"
						? signal(t - 1)
						: mode === "lead" || mode === "rally"
							? signal(-1)
							: undefined;
				if (combat) {
					const attack = close(mode, t, pose, built);
					reach.copy(attack.stock);
					axis.copy(attack.axis);
				} else if (command) {
					reach.copy(command.palm);
					if (moving)
						reach.z += 0.09 * Math.sin((Math.PI * 2 * t) / gait.seconds);
					axis.set(0, Math.sin(command.pitch), Math.cos(command.pitch));
					pose.add("spine_2", about(Y, 18 * command.point - 19 * command.rise));
					pose.add("head", about(Y, 22 * command.rise - 20 * command.point));
				} else if (load) {
					reach.copy(load.stock);
					axis.copy(load.axis);
				} else if (mode === "sprint" || lunging) {
					const swing = fast ? Math.sin((4 * Math.PI * t) / gait.seconds) : 0;
					reach.copy(
						v(
							-0.16 + 0.052 * hit,
							1.016 + 0.042 * swing + 0.05 * hit,
							0.3 +
								0.054 * swing +
								0.225 * hit -
								(lunging ? 0.078 * (1 - smooth(0.07, 0.186, t)) : 0),
						),
					);
					axis
						.set(0.09 - 0.035 * hit, 0.117 + 0.057 * swing - 0.09 * hit, 1)
						.normalize();
				} else if (receiving) {
					const deflect = smooth(0.61, 1.115, t);
					reach.lerp(v(-0.244, 0.928 - 0.094 * deflect, 0.278), braceUp);
					axis
						.lerp(
							v(
								0.71 - 0.79 * deflect,
								0.58 + 0.23 * deflect,
								0.38 + 0.04 * deflect,
							),
							braceUp,
						)
						.normalize();
				}
				if (lunging && t < 0.21) {
					const footfall = new Bones(
						built,
						built.run.at(0.35 + (t - 0.16) * 1.34),
					);
					pose = between(built, footfall, pose, smooth(0.01, 0.21, t), {
						legs: 0,
					});
				}
				for (const side of ["left", "right"] as const) {
					const fore = side === "left";
					if (command && moving && fore) continue;
					const palm =
						command && fore
							? v(0.302, 0.94, 0.139)
							: load && !fore
								? load.right
								: reach
										.clone()
										.addScaledVector(axis, fore ? (load?.grip ?? 0.308) : 0);
					const into = fore ? v(-0.53, 0.78, -0.08) : v(1, 0, 0);
					into.addScaledVector(axis, -into.dot(axis)).normalize();
					const along = axis
						.clone()
						.cross(into)
						.multiplyScalar(fore ? 1 : -1)
						.normalize();
					laid(
						pose,
						arm(
							pose,
							built,
							side,
							{ palm, into, along, about: 0.044 },
							{
								aside: fore ? 76 : 48,
								low: fore ? 0.82 : 0.33,
								protract: fore ? 18 : 3,
								curl: 1.02,
								firm: 1,
								along,
							},
						).turns,
						1,
					);
				}
				if (fall) {
					pose = falls[mode === "trip" ? "twist" : mode](
						pose,
						Math.max(0, t - 0.1),
					);
					if (mode === "trip" && t < 0.365) {
						const stride = new Bones(
							built,
							built.run.at(0.35 + (t - 0.1) * 1.28),
						);
						stride.add("spine_1", about(X, 14));
						pose = between(built, stride, pose, smooth(0.1, 0.365, t), {
							legs: 0,
							arms: 0,
						});
					}
				}
				if (pose !== bones) {
					bones.hips.copy(pose.hips);
					bones.turns.clear();
					for (const [name, q] of pose.turns) bones.turns.set(name, q);
				}
			},
		);
	}
	const clips = {
		order: clip("order"),
		lead: clip("lead"),
		rally: clip("rally"),
		guard: clip("guard"),
		press: clip("press"),
		bound: clip("bound"),
		thrust: clip("thrust"),
		wide: clip("wide"),
		beat: clip("beat"),
		butt: clip("butt"),
		reel: clip("reel"),
		march: clip("march"),
		sprint: clip("sprint"),
		flee: clip("flee"),
		load: clip("load"),
		lunge: clip("lunge"),
		parry: clip("parry"),
		trip: clip("trip"),
		charge: clip("charge"),
		lower: clip("lower"),
		dress: clip("dress"),
		fire: clip("fire"),
		start: clip("start"),
		knees: clip("knees"),
		twist: clip("twist"),
	};
	const progress = new Map<number, number>();
	function pose(i: number, t: number): Place {
		const p = soldiers[i]!,
			place = at(score.units[p.unit]!, p, t);
		const { x, z, yaw, walking, distance, charge, down, d, flinch, look, nod } =
			place;
		const front = p.rank === 0 || !!p.fill;
		const advance = front ? score.units[p.unit]!.advance : undefined;
		const takeOff = advance ? t - p.lag - advance[0] : -Infinity;
		const point: [number, number, number] = [x, 0, z];
		const { rushTime, thrust, withdrawal, load, fight } = place;
		progress.delete(i);
		let move: Place["move"] = "guard";
		if (down > 0) {
			move = p.style!;
			clips[move === "twist" && rushTime > 0 && !fight ? "trip" : move](
				i,
				point,
				yaw,
				Math.min(down + 0.1, 1.93),
			);
		} else if (fight) {
			const active = fight.move;
			if (active === "guard") {
				const pace = fight.pace;
				const run = pace > 2.48;
				const gait = run ? built.run : built.walk;
				if (pace > 0.51) {
					clips[run ? "bound" : "press"](
						i,
						point,
						yaw,
						fight.stride / (gait.speed * (run ? 1.27 : 1)) +
							p.phase * gait.seconds,
					);
					move = "run";
				} else clips.guard(i, point, yaw, t + p.phase * 2);
			} else {
				clips[active](i, point, yaw, 0.5 + fight.delta);
				move =
					active === "butt"
						? "slash"
						: active === "beat" || active === "reel"
							? "block"
							: "jab";
			}
		} else if (p.commands && (walking || withdrawal > 0)) {
			const fast = rushTime > 0.12 || withdrawal > 0.26;
			clips[fast ? "rally" : "lead"](
				i,
				point,
				yaw,
				distance / (fast ? built.run.speed * 1.27 : walk.speed),
			);
			move = "run";
		} else if (p.commands) {
			clips.order(i, point, yaw, 1 + orderTime(p, t));
			move = Math.abs(orderTime(p, t)) < 0.28 ? "slash" : "guard";
		} else if (thrust >= -0.29) {
			clips.lunge(i, point, yaw, Math.min(1.94, thrust + 0.29));
			if (thrust < 0.59) move = "jab";
		} else if (place.halt) {
			clips.lower(i, point, yaw, 0.32);
		} else if (rushTime > 0.15 || withdrawal > 0.26) {
			move = "run";
			clips[withdrawal > 0 || !front ? "flee" : "sprint"](
				i,
				point,
				yaw,
				distance / (built.run.speed * 1.27) + p.phase * 0.58,
			);
		} else if (load !== undefined) {
			progress.set(i, load);
			clips.load(i, point, yaw, load);
		} else if (p.resist && t >= p.resist.impact - 1.12) {
			clips.parry(i, point, yaw, t - p.resist.impact + 1.12);
			move = "block";
		} else if (takeOff >= -0.58 && takeOff < 0) {
			clips.lower(i, point, yaw, takeOff + 0.58);
		} else if (walking) {
			move = "run";
			clips[charge && front ? "charge" : "march"](
				i,
				point,
				yaw,
				distance / walk.speed + p.phase * 0.07 + p.rank * 0.04,
			);
		} else if (d >= -1.59 && d < 1.52) {
			clips.fire(i, point, yaw, 1.6 + d);
			if (d > -0.68 && d < 0.35) move = "jab";
		} else if (flinch > 0 && flinch < 0.78) {
			clips.start(i, point, yaw, flinch);
			move = "block";
		} else clips.dress(i, point, yaw, t + i * 0.17);
		if (look || nod)
			crowd
				.boneOf(i, "head")
				.multiply(
					new Matrix4().makeRotationFromQuaternion(
						about(Y, look).multiply(about(X, nod)),
					),
				);
		return { x, z, yaw, move, distance, down, second: fight?.delta ?? d };
	}
	const palm = (i: number, side: "right" | "left") =>
		built.hands[side].palm
			.clone()
			.applyMatrix4(crowd.boneOf(i, side + "_hand"));
	function rifle(i: number, yaw: number) {
		const u = progress.get(i);
		if (u !== undefined) return supported(yaw, u, palm(i, "left"));
		const trigger = palm(i, "right"),
			forward = palm(i, "left").sub(trigger).normalize();
		const base = new Quaternion().setFromAxisAngle(Y, yaw);
		const aim = new Quaternion()
			.setFromUnitVectors(Z.clone().applyQuaternion(base), forward)
			.multiply(base);
		return new Matrix4().makeRotationFromQuaternion(aim).setPosition(trigger);
	}
	return { crowd, pose, rifle, palm, progress };
}
