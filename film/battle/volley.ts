/** Files behind the principal archers share one sampled draw cycle. Each bow releases exactly one projectile. */
import * as T from "three";
import type { Model } from "../../src/people/model";
import { makeCrowd } from "../../src/crowd";
import { bowAt, BOWS, LOOSED, type PersonNow } from "../../src/play";
import { randomOf } from "../../src/algorithms/random";
import { archeryKit, clearString, elevation, sight } from "./bow";
import { arrowAt, type Field } from "./drill";
import type { line } from "./line";
import { missile, release } from "./armour";

const steps = 192;
const interval = BOWS.shoot / steps;
export async function volley(
	model: Model,
	group: NonNullable<Field["rain"]>,
	seed: number,
	troop: NonNullable<ReturnType<typeof line>>,
	wall: Field["formations"][number],
) {
	const root = new T.Group(),
		random = randomOf(seed);
	const { from, into, spread, count, at, flight, columns } = group;
	const facing = -wall.facing;
	const yaw = (facing * Math.PI) / 2 - (facing * (78 * Math.PI)) / 180;
	const bodies = makeCrowd(
		model,
		Array.from({ length: count }, (_, n) => ({
			seed: seed + n,
			sex: 1,
			age: "young",
			hair: n % 2 ? "part" : "crop",
			outfit: "tunic",
			coat: n % 2 ? "#36576c" : "#2d546d",
		})),
	);
	root.add(bodies.object);
	const kit = archeryKit();
	const bows = Array.from({ length: count }, () => kit.make());
	await Promise.all(bows.map((b) => b.ready));
	const poses: T.Matrix4[] = [];
	const posture = (since: number): PersonNow => ({
		at: [0, 0],
		yaw: 0,
		holds: "bow",
		turned: facing === 1 ? true : undefined,
		use: { how: "shoot", what: "bow", since, long: BOWS.shoot },
	});
	const aim = bodies.cycle(
		BOWS.shoot,
		steps,
		posture,
		{ prop: () => bows[0]! },
		(built, actor, t) => {
			clearString(
				actor.bones,
				built,
				actor.root,
				actor.holds!,
				bows[0]!.draws!,
				t,
				facing,
			);
			poses[Math.round(t / interval)] = actor.holds!.clone();
		},
	);
	// Long crowd cycles solve only the requested frames. Ask for the release
	// pose explicitly, including when the first frame drawn is after the volley.
	aim(0, [0, 0, 0], yaw, LOOSED);
	const launch = poses[Math.round(LOOSED / interval)];
	if (!launch) throw Error("矢を放す瞬間の弓の位置がありません");
	const shots = bows.map((b, i) => {
		const z = spread * ((i % columns) / Math.max(columns - 1, 1) - 0.5);
		const row = Math.floor(i / columns);
		const spot: [number, number, number] = [
			from[0] - facing * row * 1.54,
			0,
			from[2] + z + 0.31 * (row % 2),
		];
		const base = new T.Matrix4().makeRotationY(yaw).setPosition(...spot);
		const fileCount = Math.min(wall.count, wall.columns);
		const across = (i % columns) / Math.max(columns - 1, 1);
		const file = Math.round((1 - across) * (fileCount - 1));
		const pin = troop.pin(
			into,
			file,
			(random() - 0.5) * 0.29,
			(row % 2 ? -1 : 1) * (0.14 + random() * 0.131),
		);
		const when = at + random() * 0.33 + row * 0.07,
			dt = flight * (0.94 + 0.12 * random());
		troop.draw(when + dt);
		const fixed = pin();
		const end = new T.Vector3().setFromMatrixPosition(fixed);
		const dart = missile();
		root.add(b.object, dart);
		b.object.matrixAutoUpdate = false;
		// Each archer has a different pin, height and flight time. The shared
		// draw stays level until the final lift around this archer's own spine.
		aim(i, spot, yaw, LOOSED);
		const spine = bodies.boneOf(i, "spine_2");
		const upper = [
			"spine_2",
			"spine_3",
			"neck",
			"head",
			...["left", "right"].flatMap((s) =>
				["shoulder", "arm", "elbow", "hand"].map((part) => s + "_" + part),
			),
		].map((name) => bodies.boneOf(i, name));
		const { angle, start } = sight(
			kit,
			base.clone().multiply(launch),
			new T.Vector3().setFromMatrixPosition(spine),
			end,
			dt,
		);
		const localAxis = arrowAt(start, end, dt, dt).axis.transformDirection(
			fixed.invert(),
		);
		function draw(t: number) {
			const since = T.MathUtils.clamp(
				t - when + LOOSED,
				0,
				BOWS.shoot - interval,
			);
			aim(i, spot, yaw, since);
			const now = bowAt("shoot", since);
			if (t > when) delete now.arrow;
			b.draws!.set(0, now);
			b.object.matrix.multiplyMatrices(
				base,
				poses[Math.round(since / interval)]!,
			);
			const { matrix } = elevation(
				angle,
				since,
				new T.Vector3().setFromMatrixPosition(spine),
			);
			for (const bone of upper) bone.premultiply(matrix);
			b.object.matrix.premultiply(matrix);
			b.object.matrixWorldNeedsUpdate = true;
			dart.visible = t > when;
			if (t >= when) {
				const { point, axis } = arrowAt(start, end, t - when, dt);
				if (t >= when + dt) {
					const surface = pin();
					point.setFromMatrixPosition(surface);
					axis.copy(localAxis).transformDirection(surface);
				}
				dart.position.copy(point);
				dart.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis);
			}
		}
		return { draw, when, bow: b.object, dart };
	});
	return {
		root,
		shots,
		draw(t: number) {
			for (const shot of shots) shot.draw(t);
		},
		dispose() {
			bodies.object.removeFromParent();
			bodies.dispose();
			for (const b of bows) {
				b.object.removeFromParent();
				b.dispose();
			}
			release(root);
		},
	};
}
