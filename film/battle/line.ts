import { Matrix4, Vector3 } from "three";
import { joints } from "../../src/crowd/shape";
import { gripsAt } from "../../src/crowd/carry";
import { about, X } from "../../src/acting/turns";
import { smooth } from "../../src/algorithms/vector";
import { makeCrowd, type Extra } from "../../src/crowd";
import { members } from "../../src/crowd/people";
import type { Model } from "../../src/people/model";
import type { Formation, Duel } from "./drill";
import { weight } from "./weight";
import { rankFile } from "./files";
import { spears } from "./shafts";

/** Behind the close performers, sample a shared stride by distance, including the horses' hooves. */
export function line(
	model: Model,
	groups: Formation[],
	seed: number,
	duels: Duel[] = [],
) {
	const soldiers = groups.flatMap((g, group) =>
		Array.from({ length: g.count }, (_, i) => ({
			g,
			path: rankFile(g, i, seed),
			struck: duels.find((d) => d.into?.[0] === group && d.into[1] === i)
				?.into?.[2],
		})),
	);
	if (!soldiers.length) return;
	const extras = soldiers.map(({ g }, n): Extra => ({
		seed: seed + n,
		equipment: g.era,
		coat: g.era === "roman" ? "#9c2e22" : "#264e6b",
		mount: g.mount ? "horse" : "foot",
		age: "young",
		sex: 1,
		hair: "crop",
		skin: 0.32 + 0.04 * (n % 7),
	}));
	const cast = makeCrowd(model, extras);
	const tilt = spears(
		cast.object,
		soldiers.map(({ g }) => !!g.mount),
	);
	const { built, scale } = members(model, [extras[0]!])[0]!;
	const idle = cast.cycle(6, 18, () => ({ at: [0, 0], yaw: 0 }));
	const raise = cast.cycle(
		2,
		30,
		() => ({ at: [0, 0], yaw: 0 }),
		{},
		(_, { bones }, t) => {
			const k = smooth(0, 1, t) * (1 - smooth(1, 2, t));
			bones.add("spine_3", about(X, -34 * k));
			bones.add("neck", about(X, 24 * k));
		},
	);
	// Each adjacent pair runs its own clock through brace, extension and recoil.
	const grapple = cast.cycle(
		4,
		72,
		() => ({ at: [0, 0], yaw: 0 }),
		{},
		(build, { bones }, t) => {
			const strength = Math.min(1, t, 4 - t);
			const drive = Math.max(0, t - 2) * strength;
			const recoil = Math.max(0, 2 - t) * strength;
			weight(
				bones,
				build,
				strength,
				{
					ready: 1,
					front: 0,
					back: 0,
					load: 0,
					brace: 0.6,
					drive: drive * 0.85,
					yielding: recoil * 0.8,
					stamp: 0,
				},
				0,
			);
			bones.add("spine_2", about(X, 8 * drive - 9 * recoil));
			bones.add("neck", about(X, -7 * drive));
		},
	);
	const stride = (gait: typeof built.walk) =>
		cast.cycle(
			gait.seconds,
			24,
			() => ({ at: [0, 0], yaw: 0 }),
			{},
			(_, { bones }, t) => {
				const frame = gait.at(t);
				bones.hips.copy(frame.hips);
				bones.turns.clear();
				for (const [name, q] of frame.turns) bones.turns.set(name, q);
				bones.add("spine_1", about(X, gait === built.run ? 12 : 5));
			},
		);
	const walk = stride(built.walk),
		run = stride(built.run);
	const ride = cast.cycle(40, 640, (t) => ({
		at: [0, 0],
		yaw: 0,
		going: { gait: "canter", gone: t + 4, total: 52 },
	}));
	return {
		/** Skin the impact point by the same chest joint as the shield in crowd/equipment. */
		pin(group: number, column: number, offset: number, above: number) {
			const g = groups[group]!;
			const index = soldiers.findIndex(({ g: it }) => it === g) + column;
			const skeleton = cast.object.skeleton;
			const first = index * joints.length;
			const hip =
				-skeleton.boneInverses[first + joints.indexOf("hips")]!.elements[13]!;
			const chest = first + joints.indexOf("spine_3");
			const frame = skeleton.bones[chest]!.matrixWorld;
			const rest = gripsAt(hip, "shield").left.add(
				new Vector3(offset, above, g.era === "roman" ? 0.087 : 0.078),
			);
			const local = rest.applyMatrix4(skeleton.boneInverses[chest]!);
			return () =>
				new Matrix4()
					.copy(frame)
					.multiply(new Matrix4().makeTranslation(local.x, local.y, local.z));
		},
		object: cast.object,
		dispose: cast.dispose,
		draw(t: number) {
			soldiers.forEach(({ g, path, struck }, n) => {
				const {
					x,
					z,
					yaw,
					velocity,
					engaged,
					up,
					fight,
					lean,
					time,
					phase,
					gone,
					turned,
					pitch,
				} = path.at(t);
				const point: [number, number, number] = [x, 0, z];
				const speed = Math.abs(velocity);
				if (struck !== undefined && Math.abs(t - struck) < 0.56) {
					const hit = t - struck;
					grapple(
						n,
						point,
						yaw,
						2 +
							0.48 * smooth(-0.49, -0.17, hit) * (1 - smooth(-0.1, 0.03, hit)) -
							0.99 * smooth(0, 0.135, hit) * (1 - smooth(0.16, 0.54, hit)),
					);
				} else if (up > 0) raise(n, point, yaw, up);
				else if ((engaged || speed < 0.09) && fight > 0)
					grapple(n, point, yaw, fight * (2 + lean));
				else if (speed < 0.09 && (turned === 0 || turned === 1))
					idle(n, point, yaw, time + phase * 5);
				else if (g.mount) ride(n, point, yaw, Math.abs(gone) + phase * 1.45);
				else {
					const fast = g.press
						? time < g.press[0] + 0.6
						: g.move?.some(([, d]) => Math.abs(d) > 6);
					const travel = gone * (1 - 2 * turned);
					const strideTime =
						travel / (scale * (fast ? built.run : built.walk).speed);
					(fast ? run : walk)(
						n,
						point,
						yaw,
						strideTime + phase * 0.91 + turned * 1.19,
					);
				}
				tilt(n, pitch);
			});
		},
	};
}
