/** Two lines of infantry on one continuous clock, including a second rank taking the place of the fallen. */
import * as T from "three";
import type { Context, Shot } from "../types";
import { cast } from "../cast";
import { people } from "../people";
import { createPlainRoad } from "../../src/stages/sand-road";
import { smooth } from "../../src/algorithms/vector";
import { featured, type Casting } from "../battle/featured";
import { compile, type Score } from "./orders";
import { steel } from "../battle/armour";
import { company, muzzle, swordAngle } from "./drill";
import { uniforms, dropped } from "./kit";
import { loading } from "./loading";
import { powder } from "./powder";

/** Actors and powder alone, for a stage whose lighting and camera are supplied by the caller. */
export async function battalions(
	score: Score,
	seed: number,
	roles: Casting["roles"] = {},
) {
	const { soldiers, shots } = compile(score, seed);
	const ids = soldiers.map((s) => s.role);
	for (const id of ids)
		if (id && !roles[id]) throw Error("配役がありません " + id);
	const root = new T.Group();
	const drill = company(await people(), score, soldiers, seed);
	const { crowd } = drill;
	const swords = soldiers.map((p) => {
		if (!p.commands) return;
		const { group } = steel("sword");
		group.scale.set(1.65, 1.74, 1.18);
		root.add(group);
		return group;
	});
	root.add(crowd.object);
	const principals = ids.some(Boolean)
		? featured(root, crowd, ids, { make: await cast(), roles })
		: undefined;
	const kits = score.units.map((g) => uniforms(root, g));
	const frame = (i: number, t: number) => drill.rifle(i, drill.pose(i, t).yaw);
	const muzzles = shots.map(({ i, time }) => muzzle(frame(i, time)));
	const releases = soldiers.map((p) =>
		p.fight || p.sprint || p.resist || p.load ? 0 : 0.126,
	);
	const released = soldiers.map((s, i) =>
		s.fall === undefined ? undefined : frame(i, s.fall + releases[i]!),
	);
	const smoke = powder(score, soldiers, shots, muzzles, seed);
	const headwear = new T.Matrix4()
		.makeTranslation(0, 0.078, 0)
		.scale(new T.Vector3(1.105, 1, 1.105));
	const hidden = new T.Matrix4().makeScale(0, 0, 0);
	const webbing = new T.Matrix4()
		.makeScale(1.09, 1.29, 1.41)
		.setPosition(0, 0.035, 0.023);
	const joint = new T.Matrix4(),
		length = new T.Vector3();
	return {
		root,
		air: smoke.object,
		shots,
		muzzles,
		draw(t: number) {
			smoke.draw(t);
			const poses = soldiers.map((_, i) => drill.pose(i, t));
			principals?.draw(poses, t);
			for (const [i, p] of soldiers.entries()) {
				const g = score.units[p.unit]!,
					kit = kits[p.unit]!,
					j = p.rank * g.files + p.file;
				const pose = poses[i]!;
				const head = crowd.boneOf(i, "head"),
					chest = crowd.boneOf(i, "spine_3");
				kit.faces.set(j, p.role ? hidden : head);
				kit.hats.set(j, p.role ? joint.multiplyMatrices(head, headwear) : head);
				kit.packs.set(
					j,
					p.role ? joint.multiplyMatrices(chest, webbing) : chest,
				);
				const sword = swords[i];
				if (sword) {
					sword.position.copy(drill.palm(i, "right"));
					sword.rotation.set(-swordAngle(p, t), pose.yaw, 0, "YXZ");
					kit.guns.set(j, hidden);
					kit.rods.set(j, hidden);
					kit.papers.set(j, hidden);
					continue;
				}
				const release = releases[i]!;
				const gun =
					pose.down > release
						? dropped(released[i]!, pose.down - release, g.facing, p.phase)
						: drill.rifle(i, pose.yaw);
				kit.guns.set(j, gun);
				const u = drill.progress.get(i);
				const rod = u === undefined ? 0 : loading(u).rod;
				kit.rods.set(
					j,
					rod > 0.002
						? joint
								.copy(gun)
								.setPosition(muzzle(gun))
								.scale(length.set(1, 1, rod))
						: hidden,
				);
				kit.papers.set(
					j,
					u !== undefined && u > 0.114 && u < 0.472
						? joint.makeTranslation(drill.palm(i, "right"))
						: hidden,
				);
			}
			return {
				soldiers: poses.length,
				loading: drill.progress.size,
				contacts: soldiers.filter((s) => s.resist && s.resist.impact <= t)
					.length,
				exchanges: score.melee?.blows.filter((c) => c[0] <= t).length ?? 0,
				shots: shots.filter((a) => a.time <= t).length,
				fallen: poses.filter((a) => a.down > 0).length,
				filled: soldiers.filter((s) => s.fill && t >= s.fill[1]).length,
			};
		},
		dispose() {
			for (const sword of swords)
				sword?.traverse((node) => {
					if (node instanceof T.Mesh) {
						node.geometry.dispose();
						node.material.dispose();
					}
				});
			principals?.dispose();
			for (const kit of kits) kit.dispose();
			crowd.object.removeFromParent();
			crowd.dispose();
			root.removeFromParent();
			smoke.dispose();
		},
	};
}

export async function infantry(
	{ renderer, seed }: Context,
	score: Score,
	roles: Casting["roles"],
): Promise<Shot> {
	const troops = await battalions(score, seed, roles);
	const { root, shots, muzzles } = troops;
	const standing = { object: root, bulks: [] };
	const stage = createPlainRoad(renderer, { seed, name: "plain-road" });
	const size = renderer.getSize(new T.Vector2());
	stage.resize(size.x, size.y, renderer.getPixelRatio());
	await stage.prepare(undefined, [score.hour]);
	stage.air.add(troops.air);
	stage.actors.add(root);
	let info: Record<string, unknown> = {};
	return {
		draw({ time: t }) {
			const progressOfBattle = troops.draw(t);
			const now = renderer.getSize(new T.Vector2());
			if (!size.equals(now)) {
				size.copy(now);
				stage.resize(size.x, size.y, renderer.getPixelRatio());
			}
			const k = score.cuts.findLastIndex((c) => c.at <= t),
				c = score.cuts[k]!;
			const progress = smooth(c.at, score.cuts[k + 1]?.at ?? score.duration, t);
			const eye = new T.Vector3(...c.eye).lerp(
				new T.Vector3(...(c.end ?? c.eye)),
				progress,
			);
			const to = new T.Vector3(...c.to).lerp(
				new T.Vector3(...(c.aim ?? c.to)),
				progress,
			);
			for (const [n, shot] of shots.entries()) {
				const dt = t - shot.time;
				if (dt < 0 || dt > 0.33) continue;
				const shake =
					(0.039 * Math.exp(-dt * 10)) /
					(1 + 0.22 * eye.distanceTo(muzzles[n]!));
				to.y += shake * Math.sin(dt * 83);
				to.x += shake * Math.sin(dt * 113);
			}
			stage.draw(
				{ eye: eye.toArray(), to: to.toArray(), fov: c.fov, near: 0.055 },
				t,
				score.hour,
				[standing],
			);
			info = { cut: c.note, ...progressOfBattle };
		},
		inspect: () => info,
		dispose() {
			troops.dispose();
			stage.dispose();
		},
	};
}
