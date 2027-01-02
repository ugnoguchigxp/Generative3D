import { Vector3, type Camera } from "three";
import type { PersonNow } from "../src/play";
import type { Around } from "../src/player/drawn";
import { createActors } from "../src/acting";
import { people } from "./people";

/** A cast sharing one model. Targets are in the coordinate system of the stage. */
export async function cast() {
	const actors = createActors(await people());
	const player = (asked: Parameters<typeof actors.person>[0]) => {
		const actor = actors.person(asked);
		const built = actors.built(asked);
		const bearing = (side: "left" | "right") => {
			const hand = built.hands[side],
				foot = built.feet[side];
			return {
				palm: hand.palm.clone().addScaledVector(hand.faces, 0.009),
				sole: foot.ball.clone().setY(-foot.high),
			};
		};
		const absent = (name: string): never => {
			throw new Error(
				`舞台に ${name} がありません。対象を渡すか film/play.ts を使ってください。`,
			);
		};
		const emptyStage = {
			groundAt: () => 0,
			prop: absent,
			lying: absent,
			worn: absent,
			reach: absent,
			stature: absent,
			facing: absent,
			feels: absent,
			sits: () => false,
		};
		return {
			actor,
			bearings: { left: bearing("left"), right: bearing("right") },
			pose(
				now: PersonNow,
				second: number,
				targets: Record<string, Vector3>,
				stage?: Partial<Around>,
			) {
				actor.stand(now, second, {
					...emptyStage,
					seen: (name) =>
						Object.hasOwn(targets, name)
							? targets[name]!.clone()
							: absent(name),
					...stage,
				});
			},
			/** Projection uses the actual posed joints. The shader moves pupils separately. */
			face(camera: Camera) {
				const point = (p: Vector3) => {
					const v = p.clone().project(camera);
					return { x: (1 + v.x) / 2, y: (1 - v.y) / 2, depth: v.z };
				};
				const head = actor.head();
				const eye = (side: string) => {
					const bone = actor.object.getObjectByName(side + "_eye");
					if (!bone) return { unavailable: "眼の関節がありません" };
					return point(bone.getWorldPosition(new Vector3()));
				};
				return {
					head: point(new Vector3(...head.at)),
					left: eye("left"),
					right: eye("right"),
					occlusion: { unavailable: "深度や物体 ID を記録していません" },
					pupilAngle: {
						unavailable: "瞳はシェーダーで動き、眼の関節の回転からは測れません",
					},
				};
			},
		};
	};
	/** 腕だけを出す時（film/arm/limb.ts）にも、同じ人の仕立てを使い回す。 */
	return Object.assign(player, { actors });
}
