/** Use the speaking cast for the foreground of a crowd. The hands, feet
 * and armour all follow the same sampled joints as the other fighters. */
import { Group, Matrix4, Quaternion } from "three";
import { joints } from "../../src/crowd/shape";
import type { makeCrowd } from "../../src/crowd";
import { fingers } from "../../src/acting/arms";
import type { cast } from "../cast";
import type { Place } from "./exchange";
import { smooth } from "../../src/algorithms/vector";

export type Casting = {
	make: Awaited<ReturnType<typeof cast>>;
	roles: Record<string, Record<string, unknown>>;
};
export function featured(
	root: Group,
	crowd: ReturnType<typeof makeCrowd>,
	ids: (string | undefined)[],
	{ make, roles }: Casting,
) {
	const geometry = crowd.object.geometry;
	// The shared geometry is indexed by bone. Leave all other uniforms intact.
	const indices = geometry.index!;
	const skin = geometry.getAttribute("skinIndex");
	const kept: number[] = [];
	for (let k = 0; k < indices.count; k += 3) {
		const index = indices.getX(k);
		if (!ids[Math.floor(skin.getX(index) / joints.length)])
			kept.push(index, indices.getX(k + 1), indices.getX(k + 2));
	}
	geometry.setIndex(kept);
	const cast = ids.flatMap((id, i) => {
		if (!id) return [];
		const player = make(roles[id]!);
		const body = player.actor.object;
		const built = make.actors.built(roles[id]!);
		root.add(body);
		const links = joints.map((name) => ({
			node: body.getObjectByName(name)!,
			source: crowd.boneOf(i, name),
		}));
		const grip = (["left", "right"] as const).flatMap((side) =>
			fingers(built, side, 2.98, true).map(([name, closed]) => ({
				joint: body.getObjectByName(name),
				closed,
			})),
		);
		const tmp = new Matrix4(),
			open = new Quaternion();
		return [
			{
				i,
				draw(p: Place, t: number) {
					const mood =
						p.down || (p.move === "block" && p.second > 0)
							? "pained"
							: p.move === "slash" || p.move === "jab"
								? "angry"
								: "grave";
					player.pose(
						{
							at: [p.x, p.z],
							yaw: p.yaw,
							feels: { mood, how: 0.91, before: "calm" },
						},
						t,
						{},
					);
					// Set each joint in its actual parent's frame. Facial features and cloth
					// retain their own rig, including expression, blinking and the fingers.
					body.updateMatrixWorld(true);
					for (const { node, source } of links) {
						tmp.copy(node.parent!.matrixWorld).invert().multiply(source);
						tmp.decompose(node.position, node.quaternion, node.scale);
						node.updateMatrixWorld(false);
					}
					const letGo = smooth(0.15, 0.34, p.down);
					for (const { joint, closed } of grip)
						joint?.quaternion.copy(closed).slerp(open, letGo);
				},
				dispose() {
					body.removeFromParent();
					player.actor.dispose();
				},
			},
		];
	});
	return {
		draw(poses: Place[], second: number) {
			for (const m of cast) m.draw(poses[m.i]!, second);
		},
		dispose() {
			for (const m of cast) m.dispose();
		},
	};
}
