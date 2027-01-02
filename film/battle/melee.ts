import * as T from "three";
import type { line } from "./line";
import type { Model } from "../../src/people/model";
import { makeCrowd, type Extra } from "../../src/crowd";
import { between } from "../../src/acting/keys";
import { arm, laid } from "../../src/acting/arms";
import { Bones, X, Y, Z, about } from "../../src/acting/turns";
import { smooth } from "../../src/algorithms/vector";
import { board, helmet, steel, release } from "./armour";
import { weight } from "./weight";
import { drop, releaseAt, topple } from "./fall";
import { pulse, type Duel, type Formation } from "./drill";
import { featured, type Casting } from "./featured";
import { flanking, type Flank } from "./flank";
import { exchange, type Move, type Place } from "./exchange";

// The two hands and helmet follow the skin. Batch all copies of each part,
// including the swords and shields which have left their owners' hands.
function equipment(root: T.Group, example: T.Group, count: number) {
	example.updateMatrixWorld(true);
	const parts: { mesh: T.InstancedMesh; local: T.Matrix4 }[] = [];
	example.traverse((child) => {
		if (!(child instanceof T.Mesh)) return;
		const mesh = new T.InstancedMesh(child.geometry, child.material, count);
		mesh.frustumCulled = false;
		mesh.castShadow = mesh.receiveShadow = true;
		root.add(mesh);
		parts.push({ mesh, local: child.matrixWorld.clone() });
	});
	const frame = new T.Matrix4();
	return {
		example,
		set(n: number, world: T.Matrix4) {
			for (const { mesh, local } of parts) {
				mesh.setMatrixAt(n, frame.multiplyMatrices(world, local));
				mesh.instanceMatrix.needsUpdate = true;
			}
		},
		dispose() {
			for (const { mesh } of parts) mesh.dispose();
			release(example);
		},
	};
}
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export function melee(
	model: Model,
	duels: Duel[],
	seed: number,
	troop?: ReturnType<typeof line>,
	flank?: Flank,
	casting?: Casting,
) {
	if (!duels.length && !flank?.groups.length) return;
	const root = new T.Group();
	const pairs = duels.flatMap((duel) => {
		let pin: (() => T.Matrix4) | undefined;
		let goal: T.Vector3 | undefined;
		if (duel.into && troop) {
			const [g, n, time] = duel.into;
			troop.draw(time);
			pin = troop.pin(g, n, 0, 0.08);
			goal = new T.Vector3().setFromMatrixPosition(pin());
		}
		const pair = exchange(duel, goal);
		function member(side: Formation["era"], following = false) {
			return {
				side,
				following,
				pin: following ? pin : undefined,
				id: undefined,
				crest: false,
				bare: false,
				place: (t: number) => pair.at(side, t, following),
				fall:
					!following && duel.defeat && side !== pair.winner
						? pair.last
						: undefined,
			};
		}
		return [
			member("greek"),
			member("roman"),
			...(duel.pass === undefined ? [] : [member(pair.winner, true)]),
		];
	});
	const roles = [
		...pairs,
		...(flank
			? flanking(flank).map((r) => ({ ...r, pin: undefined, following: false }))
			: []),
	];
	const cast = makeCrowd(
		model,
		roles.map(({ side }, i): Extra => ({
			seed: seed + i,
			age: "young",
			sex: 1,
			free: true,
			hair: "crop",
			outfit: "tunic",
			coat: side === "roman" ? "#9e3021" : "#214c72",
			skin: 0.29 + 0.05 * (i % 6),
		})),
	);
	root.add(cast.object);
	const principals =
		casting && roles.some((r) => r.id)
			? featured(
					root,
					cast,
					roles.map((r) => r.id),
					casting,
				)
			: undefined;
	const gear = (roman: boolean) => {
		const n = roles.filter((r) => (r.side === "roman") === roman).length;
		return {
			head: equipment(root, helmet(roman, false), n),
			shield: equipment(root, board(roman ? "long" : "round"), n),
			used: 0,
		};
	};
	const roman = gear(true),
		greek = gear(false);
	const blade = steel("sword");
	const swords = equipment(root, blade.group, roles.length);
	const built = cast.builtOf(0);
	const fall = { knees: topple(built, "knees"), twist: topple(built, "twist") };
	const gait = built.run;
	// Sample one set of body mechanics per build. Arrival, opponent and
	// subsequent path belong to the pair, never to a repeating crowd loop.
	function clip(move: Move, entry = false) {
		const running = move === "run";
		const duration = running ? gait.seconds : 2;
		return cast.cycle(
			duration,
			running ? 26 : 60,
			() => ({ at: [0, 0], yaw: 0 }),
			{},
			(body, { bones }, t) => {
				const d = t - 0.7;
				const collapse = move === "knees" || move === "twist";
				const strike = move === "slash" || move === "jab";
				const receive = move === "block" || move === "checked" || collapse;
				const drive = strike ? 0.86 * pulse(d - 0.035, 0.29, 0.49) : 0;
				// A flank attack interrupted at the top of its backswing.
				const load =
					move === "checked"
						? pulse(d + 0.335, 0.206, 0.276)
						: strike
							? pulse(d + 0.295, 0.314, 0.25)
							: 0;
				const brace = receive ? pulse(d, 0.46, 0.39) : 0;
				const recoil = receive ? pulse(d - 0.177, 0.177, 0.44) : 0;
				const cut = move === "slash" ? pulse(d - 0.205, 0.22, 0.41) : 0;
				const high = move === "slash" || move === "checked" ? load : 0;
				let pose = bones;
				if (running) {
					pose = new Bones(body, gait.at(t));
					pose.add("spine_1", about(X, 11));
				} else {
					weight(
						pose,
						body,
						1,
						{
							front: strike
								? smooth(-0.39, -0.12, d) * (1 - smooth(0.18, 0.53, d))
								: 0,
							back: recoil,
							drive,
							load,
							brace,
							yielding: recoil,
							stamp: strike ? pulse(d + 0.07, 0.084, 0.16) : 0,
							ready: 1,
						},
						0.017 * Math.sin(5 * t),
					);
					pose.add(
						"spine_2",
						about(Y, 26 * drive - 30 * load + 27 * cut - 25 * recoil),
					);
					pose.add("spine_1", about(X, 12 * drive - 18 * recoil + 10 * cut));
					pose.add("neck", about(X, 11 * recoil - 10 * drive));
					if (entry && d < -0.235) {
						const stride = new Bones(
							body,
							gait.at(gait.seconds * 0.5 + ((d + 0.39) * 2.44) / gait.speed),
						);
						stride.add("spine_1", about(X, 11));
						pose = between(body, stride, pose, smooth(-0.56, -0.235, d), {
							legs: 0,
						});
					}
					if (collapse) pose = fall[move](pose, d);
					if (move === "guard")
						pose.add("spine_2", about(Y, 7 * Math.sin(t * Math.PI)));
				}
				const hold = collapse ? 1 - smooth(0.15, 0.34, d) : 1;
				const grip = (side: "left" | "right", delta: T.Vector3) => {
					const palm = pose.at(side + "_arm").add(delta);
					const into = v(side === "left" ? -1 : 1);
					laid(
						pose,
						arm(
							pose,
							body,
							side,
							{ palm, into, along: Z, about: 0.032 },
							{ aside: 31, curl: 0.9, along: Z, firm: 1, protract: 8 },
						).turns,
						hold,
					);
				};
				grip(
					"left",
					v(
						0.06 + 0.11 * drive,
						-0.37 + 0.2 * brace - 0.12 * recoil,
						0.27 + 0.02 * brace - 0.115 * recoil,
					),
				);
				grip(
					"right",
					v(
						-0.085 - 0.09 * load + 0.21 * cut,
						-0.32 + 0.69 * high + 0.21 * drive - 0.28 * cut,
						0.242 - 0.23 * load + 0.104 * drive,
					),
				);
				if (pose !== bones) {
					bones.hips.copy(pose.hips);
					bones.turns.clear();
					for (const [k, q] of pose.turns) bones.turns.set(k, q);
				}
			},
		);
	}
	const clips = {
		guard: clip("guard"),
		block: clip("block"),
		checked: clip("checked"),
		slash: clip("slash"),
		jab: clip("jab"),
		knees: clip("knees"),
		twist: clip("twist"),
		run: clip("run"),
	};
	const entering = {
		block: clip("block", true),
		slash: clip("slash", true),
		jab: clip("jab", true),
	};
	const plumes: T.Group[] = [];
	const players = roles.map(({ side, place, fall, pin, crest }, i) => {
		const plume = crest ? helmet(side === "roman", true) : undefined;
		if (plume) {
			plume.matrixAutoUpdate = false;
			root.add(plume);
			plumes.push(plume);
		}
		const kit = side === "roman" ? roman : greek;
		const index = kit.used++;
		const sword = new T.Group(),
			shield = new T.Group();
		const palm = (side: "left" | "right") =>
			built.hands[side].palm
				.clone()
				.applyMatrix4(cast.boneOf(i, side + "_hand"));
		function pose(p: Place, t: number) {
			const { x, z, yaw, move, second, distance, down } = p;
			const u =
				move === "run"
					? distance / gait.speed +
						(roles[i]!.following ? i * 0.127 : gait.seconds * 0.5)
					: move === "guard"
						? t + i * 0.42
						: 0.7 + Math.min(1.1, second);
			const play =
				p.entry && (move === "slash" || move === "block" || move === "jab")
					? entering[move]
					: clips[move];
			play(i, [x, 0, z], yaw, u);
			shield.position.copy(palm("left"));
			shield.rotation.set(
				-0.12,
				yaw -
					0.19 +
					(move === "block" || move === "checked"
						? 0.34 * pulse(second, 0.41, 0.49)
						: 0),
				-0.12,
				"YXZ",
			);
			sword.position.copy(palm("right"));
			const slash = move === "slash";
			const raise =
				move === "checked"
					? pulse(second + 0.335, 0.206, 0.276)
					: slash
						? pulse(second + 0.26, 0.34, 0.23)
						: 0;
			const swing = slash ? pulse(second - 0.2, 0.216, 0.43) : 0;
			const angle =
				-0.88 - 1.73 * raise + 1.87 * swing + 0.48 * smooth(0, 0.29, down);
			sword.rotation.set(angle, yaw - 0.23 + 0.82 * swing, 0, "YXZ");
		}
		function detach() {
			const t = fall! + releaseAt;
			pose(place(t), t);
			const loose = (prop: T.Group, src: T.Group, board: boolean) => {
				prop.add(src);
				const animate = drop(prop, side === "roman" ? -1 : 1, board);
				prop.remove(src);
				return animate;
			};
			return [
				loose(sword, swords.example, false),
				loose(shield, kit.shield.example, true),
			];
		}
		const drops = fall !== undefined ? detach() : [];
		return {
			place,
			pose,
			shield,
			sword,
			draw(p: Place, other: T.Group) {
				if (p.move === "slash" || p.move === "jab") {
					const aim = pin
						? v().setFromMatrixPosition(pin())
						: other.localToWorld(v(0, p.move === "slash" ? 0.16 : 0, 0.19));
					const tip = aim.sub(sword.position);
					const strike = new T.Quaternion().setFromUnitVectors(
						Z,
						tip.normalize(),
					);
					sword.quaternion.slerp(
						strike,
						pulse(p.second, 0.175, p.move === "slash" ? 0.14 : 0.32),
					);
				}
				if (p.down >= releaseAt) for (const fall of drops) fall(p.down);
				shield.updateMatrix();
				sword.updateMatrix();
				if (plume || roles[i]!.bare) {
					if (plume) {
						plume.matrix.copy(cast.boneOf(i, "head"));
						plume.matrixWorldNeedsUpdate = true;
					}
					kit.head.set(index, new T.Matrix4().makeScale(0, 0, 0));
				} else kit.head.set(index, cast.boneOf(i, "head"));
				kit.shield.set(index, shield.matrix);
				swords.set(i, sword.matrix);
			},
		};
	});
	return {
		root,
		reach: blade.reach,
		players,
		cast,
		draw(t: number) {
			const moves = players.map((p) => p.place(t));
			players.forEach((p, i) => p.pose(moves[i]!, t));
			principals?.draw(moves, t);
			players.forEach((p, i) =>
				p.draw(
					moves[i]!,
					players[
						i +
							(moves[i]!.enemy ??
								(roles[i]!.following ? 0 : roles[i]!.side === "greek" ? 1 : -1))
					]!.shield,
				),
			);
		},
		dispose() {
			root.removeFromParent();
			principals?.dispose();
			for (const plume of plumes) release(plume);
			for (const kit of [roman, greek]) {
				kit.head.dispose();
				kit.shield.dispose();
			}
			swords.dispose();
			cast.dispose();
		},
	};
}
