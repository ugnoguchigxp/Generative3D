import * as T from "three";
import { createHorse } from "../../src/algorithms/horse";
import { between } from "../../src/acting/keys";
import { drill, escapeDistance, type Field } from "./drill";
import { archeryKit, clearString, elevation, sight } from "./bow";
import { drop, releaseAt, topple } from "./fall";
import { approach } from "./charge";
import { smooth } from "../../src/algorithms/vector";
import { BOWS, bowAt, LOOSED, type PersonNow } from "../../src/play";
import { arm, laid } from "../../src/acting/arms";
import { Bones, X, Y, Z, about } from "../../src/acting/turns";
import { riding } from "../riding";
import { weight } from "./weight";
import { walkMotion } from "../walking";
import type { cast } from "../cast";
import { board, helmet, release, steel } from "./armour";
import type { Action, Order, Attack } from "./drill";

type Player = Awaited<ReturnType<typeof cast>>;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const face = (o: Order) => (o.facing * Math.PI) / 2;

/** Site on a raised shield. The coordinates are local, including after it turns or drops. */
export function site(shield: T.Group, mark: Attack["mark"] = [0, 0]) {
	const [x, y] = mark;
	shield.updateWorldMatrix(true, true);
	const ray = new T.Raycaster(
		shield.localToWorld(v(x, y, 0.6)),
		v(0, 0, -1).transformDirection(shield.matrixWorld),
	);
	const hit = ray.intersectObject(shield, true)[0];
	if (!hit) throw Error("盾の外 " + mark.join(","));
	return shield.worldToLocal(hit.point);
}
export function bashGap(own: T.Group, other: T.Group) {
	const front = other.worldToLocal(own.localToWorld(site(own)));
	return front.z - site(other, [front.x, front.y]).z;
}
export async function fighter(
	make: Player,
	role: Record<string, unknown>,
	o: Order,
) {
	const player = make(role),
		built = make.actors.built(role),
		{ actor } = player;
	const mount = o.ride
		? createHorse({ breed: "arab", tack: "saddle" }, built.seed, {
				ridden: true,
			})
		: undefined;
	const horse = mount
		? riding(mount, player, {
				cloth:
					o.ride?.era === "roman" ? [0.48, 0.055, 0.035] : [0.09, 0.22, 0.36],
			})
		: undefined;
	const root = new T.Group(),
		body = actor.object;
	root.add(horse?.object ?? body);
	const weapon = o.weapon === "bow" ? undefined : steel(o.weapon);
	const shield = o.shield ? board(o.shield) : undefined;
	const kit = o.weapon === "bow" ? archeryKit() : undefined;
	const bowstring = kit?.make();
	const aims = new Map<Attack, T.Quaternion>();
	if (bowstring) {
		await bowstring.ready;
		bowstring.object.matrixAutoUpdate = false;
		root.add(bowstring.object);
	}
	if (weapon) root.add(weapon.group);
	if (shield) root.add(shield);
	const joints = built.rig.names.flatMap((name) => {
		const joint = body.getObjectByName(name);
		return joint ? [[name, joint] as const] : [];
	});
	const hips = body.getObjectByName("hips")!;
	const helm =
		o.weapon === "bow"
			? undefined
			: helmet(
					o.shield === "long" || o.ride?.era === "roman",
					!!o.ride || o.signal !== undefined || o.weapon === "spear",
				);
	if (helm) body.getObjectByName("head")!.add(helm);
	const legs: ReturnType<typeof walkMotion>[] = [];
	const startX = o.at[0] + (o.charge?.[1] ?? 0) * o.facing;
	const collapse = o.fall === undefined ? undefined : topple(built, o.collapse);
	let dropped: ReturnType<typeof drop>[] = [];
	let x = startX;
	for (const [from, distance, speed] of o.steps ?? []) {
		const motion = walkMotion(distance < 0 ? "backward" : "straight", {
			body: {
				...actor.body,
				speed: speed ?? actor.body.speed,
				quickening: actor.body.quickening * ((speed ?? 0) > 1.95 ? 4 : 1),
			},
			at: [x, o.at[1]],
			yaw: face(o),
			from,
			distance: Math.abs(distance),
		});
		legs.push(motion);
		x += distance * o.facing;
	}
	const focus = v(),
		muzzle = v();
	let bones: Bones;
	let hold = 1;
	function grip(side: "left" | "right", palm: T.Vector3, axis: T.Vector3) {
		// The fingers wrap across the shaft, with the thumb towards its point.
		const into = v(side === "left" ? -1 : 1, 0, 0);
		into.addScaledVector(axis, -axis.dot(into)).normalize();
		const along = axis
			.clone()
			.cross(into)
			.normalize()
			.multiplyScalar(side === "left" ? 1 : -1);
		laid(
			bones,
			arm(
				bones,
				built,
				side,
				{ palm, into, along, about: 0.032 },
				{ aside: 33, curl: 0.9, along, firm: 1, protract: 8 },
			).turns,
			hold,
		);
		return player.bearings[side].palm
			.clone()
			.applyQuaternion(bones.turn(side + "_hand"))
			.add(bones.at(side + "_hand"));
	}
	function apply() {
		hips.position.copy(bones.rest("hips")).add(bones.hips);
		for (const [name, joint] of joints)
			if (!name.endsWith("_eye")) joint.quaternion.copy(bones.own(name));
		body.updateMatrixWorld(true);
	}
	function pose(t: number, state: Action, destination?: T.Vector3) {
		const {
			high,
			force,
			hit,
			bash,
			fallen,
			shot,
			chamber,
			charge,
			turn,
			fold,
			reel,
			carve,
			down,
		} = state;
		const since = shot ? LOOSED + (t - shot.at) : 0;
		hold = 1 - smooth(releaseAt, releaseAt + 0.157, down);
		const run =
			charge && charge.d < 0.25 ? approach(o, charge, built) : undefined;
		const feels: PersonNow["feels"] = {
			mood: fallen || hit > 0.38 ? "pained" : force || bash ? "angry" : "grave",
			how: 0.9,
			before: "calm",
		};
		if (horse && o.ride) {
			const { metres, seconds } = o.ride;
			horse.travel(
				{
					seed: built.seed,
					second: t,
					acts: [],
					going: {
						gait: "canter",
						gone: (metres * t) / seconds,
						total: metres,
						way: (d) => ({
							x: o.at[0] + o.facing * d,
							z: o.at[1],
							yaw: face(o),
						}),
					},
				},
				{ feels },
			);
			// Both reins in the free hand, leaving the other to extend the lance.
			const [left, right] = horse.links;
			right!.rein.set(right!.bit, left!.palm, -0.1, 0.051);
		} else if (bowstring) {
			player.pose(
				{
					at: o.at,
					yaw: face(o) - (o.facing * 78 * Math.PI) / 180,
					holds: "bow",
					turned: o.facing === 1 ? true : undefined,
					use: { what: "bow", how: "shoot", long: BOWS.shoot, since },
					feels,
				},
				t,
				{},
				{ prop: () => bowstring },
			);
			const now = bowAt("shoot", since);
			if (shot && t > shot.at) delete now.arrow;
			bowstring.draws!.set(0, now);
			actor.hands(bowstring.object.matrix);
			bowstring.object.matrixWorldNeedsUpdate = true;
		} else {
			let motion: PersonNow = {
				at: [run?.x ?? startX + o.facing * escapeDistance(o, t), o.at[1]],
				yaw: face(o),
			};
			for (const leg of legs) if (t >= leg.from) motion = leg.at(t);
			if (o.collapse === "forward" && down > 0) {
				motion.yaw -= (o.flee ? -0.18 : 1.11) * smooth(0, 0.51, down);
				motion.startle = { how: "prone", since: down, long: 2.6 };
			}
			player.pose({ ...motion, feels }, t, {});
		}
		root.updateMatrixWorld(true);
		focus.copy((horse?.object ?? body).position);
		// Start each frame with the gait or saddle pose, then solve the spine, left arm and right arm in order.
		const rest = v().fromArray(
			built.joints,
			built.rig.names.indexOf("hips") * 3,
		);
		bones = new Bones(built, {
			hips: hips.position.clone().sub(rest),
			turns: new Map(joints.map(([name, b]) => [name, b.quaternion])),
		});
		if (bowstring) {
			const matrix = bowstring.object.matrix;
			clearString(
				bones,
				built,
				body.matrixWorld,
				matrix,
				bowstring.draws!,
				since,
				o.facing,
			);
			if (shot) {
				const pivot = bones.at("spine_2").applyMatrix4(body.matrixWorld);
				if (destination)
					aims.set(
						shot,
						sight(kit!, matrix, pivot, destination, shot.flight!).angle,
					);
				const angle = aims.get(shot);
				if (angle) {
					const { turn, matrix: lift } = elevation(angle, since, pivot);
					const world = body.getWorldQuaternion(new T.Quaternion());
					bones.face(
						"spine_2",
						world
							.clone()
							.invert()
							.multiply(turn)
							.multiply(world)
							.multiply(bones.turn("spine_2")),
					);
					matrix.premultiply(lift);
				}
			}
			apply();
			muzzle.copy(kit!.point(matrix));
			return;
		}
		if (!horse) {
			const planted = legs.reduce(
				(n, leg) =>
					n *
					(1 -
						smooth(leg.from - 0.28, leg.from, t) +
						smooth(leg.to, leg.to + 0.255, t)),
				1,
			);
			const active = Math.max(state.ground.ready, high);
			const stance =
				active * planted * (run?.plant ?? 1) * (1 - smooth(0.08, 0.62, fallen));
			const sway = Math.sin(t * 5.6 + (built.seed % 23));
			weight(
				bones,
				built,
				stance,
				state.ground,
				0.013 * sway,
				run ? charge : undefined,
			);
			if (run) bones = run.blend(bones);
			if (o.flee && down < 0.205) {
				const stride = new Bones(
					built,
					built.run.at(escapeDistance(o, t) / built.run.speed),
				);
				stride.add("spine_1", about(X, 11));
				bones = between(built, bones, stride, 1 - smooth(0, 0.205, down), {
					legs: 0,
				});
			}
			bones.add("spine_2", about(Y, stance * 3.2 * sway));
			bones.add("spine_1", about(X, (1 - planted) * 8 * (1 - fallen)));
		}
		bones.add(
			"spine_1",
			about(
				X,
				(1 - fallen) *
					(7 * high +
						12 * bash +
						10 * force -
						(o.flee ? -14 : 14) * hit +
						35 * fold -
						10 * reel +
						7 * carve),
			),
		);
		bones.add(
			"spine_2",
			about(
				Y,
				(1 - fallen) *
					(18 * force -
						21 * chamber -
						9 * bash +
						32 * carve -
						31 * turn +
						23 * reel),
			),
		);
		bones.add("spine_3", about(Z, -15 * turn + 12 * reel + 7 * carve));
		bones.add("neck", about(X, 8 * hit - 7 * high + 11 * fold - 15 * reel));
		bones.add("head", about(Y, -18 * turn + 19 * reel));
		if (collapse) bones = collapse(bones, down);
		if (hold === 0 && dropped.length) return;
		if (shield) {
			const point = bones
				.at("left_arm")
				.add(
					v(
						-0.11 * high - 0.18 * bash + 0.115 * force + 0.19 * turn,
						-0.38 + 0.285 * high + 0.11 * bash - 0.23 * fold,
						0.32 + 0.11 * high + 0.32 * bash - 0.135 * hit,
					),
				);
			const angle = -0.09 - high * 0.56 - hit * 0.18 + force * 0.08;
			const q = new T.Quaternion().setFromEuler(
				new T.Euler(
					angle,
					-0.18 + 0.12 * high + 0.46 * force,
					0.11 * hit + 0.43 * turn - 0.33 * reel,
				),
			);
			const palm = grip("left", point, v(0, 1, 0).applyQuaternion(q));
			shield.position.copy(body.localToWorld(palm));
			shield.quaternion
				.copy(body.getWorldQuaternion(new T.Quaternion()))
				.multiply(q);
			shield.updateMatrixWorld(true);
		}
	}
	function strike(state: Action, at?: T.Vector3) {
		if (!weapon) return;
		const { force, chamber, signal, fallen, hit, d, carve } = state;

		const slash = state.attack?.how === "slash";
		const sword = o.weapon === "sword";
		const raised = chamber * (slash ? 0.61 : 0.19) + signal * 0.65;
		const reach = weapon.reach;
		const shoulder = bones.at("right_arm");
		const hand = shoulder
			.clone()
			.add(
				v(
					horse ? -0.22 : -0.12 + 0.29 * carve,
					-0.36 + raised + 0.16 * force - 0.19 * carve,
					0.24 - 0.27 * chamber + 0.28 * force + 0.07 * carve,
				),
			);
		const axis = v(
			-0.15,
			0.75 + raised * 2 - 0.2 * hit,
			sword ? 0.68 : 0.32,
		).normalize();
		if (horse) axis.set(-0.04, 0.36, 0.93).normalize();
		const goal = at && body.worldToLocal(at.clone());
		if (goal) {
			// Keep the point moving through the impact frame. Continue a cut down
			// the shield instead of bringing it back along its incoming arc.
			if (state.attack?.how === "pursue" && d < 0) goal.z += 2.4 * d;
			if (!horse && d < 0) {
				goal.z += 1.7 * d;
				goal.y -= (slash ? 3.3 : 0.23) * d;
			}
			if (slash && d > 0) {
				goal.y -= Math.min(0.73, d * 4.6);
				goal.z -= Math.min(0.3, d * 1.89);
			}
			const forward = goal.clone().sub(hand).normalize();
			const lock =
				smooth(slash ? -0.18 : -0.27, 0, d) *
				(1 - smooth(0, horse ? 0.16 : slash ? 0.21 : 0.26, d));
			// At contact, solve backwards from the shield by the length of the blade.
			const desired = goal.clone().addScaledVector(forward, -reach);
			hand.lerp(desired, lock);
			axis.lerp(forward, force).normalize();
			if (slash) {
				axis.y += 0.82 * chamber;
				axis.z -= 1.2 * chamber;
				axis.x -= 0.41 * chamber;
			}
		}
		if (carve) axis.lerp(v(0.48, -0.59, 0.67).normalize(), carve);
		if (fallen) axis.lerp(v(-1, 0, 0.28), fallen);
		axis.normalize();
		const palm = grip("right", hand, axis);
		if (goal && force > 0) {
			axis.lerp(goal.sub(palm).normalize(), force * (1 - carve)).normalize();
		}
		if (horse && d > 0) {
			// A glancing blow. Lift and carry the point past the board instead of following the defender backwards.
			axis
				.lerp(
					v(0.03, 0.87, 0.49),
					pulseAfter(state.attack?.how === "pursue" ? d * 0.54 : d),
				)
				.normalize();
		}
		apply();
		if (state.down >= releaseAt && dropped.length) {
			for (const fall of dropped) fall(state.down);
			return;
		}
		weapon.group.position.copy(body.localToWorld(palm));
		weapon.group.quaternion.setFromUnitVectors(
			Z,
			axis.transformDirection(body.matrixWorld),
		);
		muzzle.copy(weapon.group.position).addScaledVector(axis, reach);
	}
	return {
		root,
		mountHeight: mount?.measures.high,
		prepareFall(field: Field) {
			if (o.fall === undefined || !weapon) return;
			const t = o.fall + releaseAt;
			const state = drill(field, o, t);
			pose(t, state);
			strike(state);
			dropped = [drop(weapon.group, o.facing, false)];
			if (shield) dropped.push(drop(shield, o.facing, true));
		},
		back() {
			const chest = "spine_3";
			return body.localToWorld(
				bones.at(chest).add(v(0, 0, -0.139).applyQuaternion(bones.turn(chest))),
			);
		},
		focus,
		muzzle,
		bowstring,
		shield,
		pose,
		strike,
		dispose() {
			helm?.removeFromParent();
			if (helm) release(helm);
			if (shield) release(shield);
			if (weapon) release(weapon.group);
			bowstring?.dispose();
			horse?.dispose();
			actor.dispose();
			root.removeFromParent();
		},
	};
}
const pulseAfter = (t: number) =>
	smooth(0, 0.137, t) * (1 - smooth(0.15, 0.59, t));
