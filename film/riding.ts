import * as T from "three";
import { type Horse, motion, type Rgb } from "../src/algorithms/horse";
import type { PersonNow } from "../src/play";
import { drawHorse } from "../src/props/horse/drawn";
import type { cast } from "./cast";

type Player = ReturnType<Awaited<ReturnType<typeof cast>>>;
type Seat = NonNullable<PersonNow["rides"]>;
type Motion = Omit<Seat, "seat" | "width">;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// A flat strip of leather. Rewrite the two edges in place, including when seeking backwards.
function strap(parent: T.Group, leather: T.Material, width: number) {
	const geometry = new T.BufferGeometry(),
		count = 24;
	const position = new T.BufferAttribute(new Float32Array((count + 1) * 6), 3);
	geometry.setAttribute("position", position);
	const index: number[] = [];
	for (let i = 0; i < 2 * count; i += 2)
		index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
	geometry.setIndex(index);
	const mesh = new T.Mesh(geometry, leather);
	mesh.frustumCulled = false;
	mesh.castShadow = true;
	parent.add(mesh);
	const point = v(),
		edge = v();
	return {
		geometry,
		set(
			a: T.Vector3,
			b: T.Vector3,
			out: number,
			sag: number,
			vertical = false,
		) {
			edge.set(0, vertical ? 0 : 1, vertical ? 1 : 0).multiplyScalar(width / 2);
			for (let i = 0; i <= count; i++) {
				const t = i / count,
					curve = 4 * t * (1 - t);
				point.lerpVectors(a, b, t);
				point.x += out * curve;
				point.y -= sag * curve;
				position.setXYZ(2 * i, point.x, point.y - edge.y, point.z - edge.z);
				position.setXYZ(2 * i + 1, point.x, point.y + edge.y, point.z + edge.z);
			}
			position.needsUpdate = true;
			geometry.computeVertexNormals();
		},
	};
}

/** Parent horse and actor together. The actor owns its own skeleton and can
 * return to the stage after dismounting. Targets are in the mount's frame. */
export function riding(
	horse: Horse,
	rider: Player,
	{ scale = 1, cloth }: { scale?: number; cloth?: Rgb } = {},
) {
	const mount = horse.mount;
	if (!mount)
		throw new Error(
			"乗馬用の鞍がありません。createHorse の ridden を指定してください。",
		);
	const drawn = drawHorse(horse, {
		cloth: cloth ?? [0.135, 0.34, 0.38],
		metal: [0.83, 0.65, 0.37],
	});
	const object = new T.Group(),
		body = rider.actor.object;
	drawn.object.scale.setScalar(scale);
	const width = mount.width * scale;
	object.add(drawn.object);
	const leather = new T.MeshStandardMaterial({
		color: 0x4b3027,
		roughness: 0.68,
		side: T.DoubleSide,
	});
	const brass = new T.MeshStandardMaterial({
		color: 0xc39962,
		roughness: 0.4,
		metalness: 0.38,
	});
	const bow = new T.TubeGeometry(
		new T.CatmullRomCurve3([
			v(-0.067, 0),
			v(-0.072, 0.052),
			v(-0.046, 0.125),
			v(0, 0.155),
			v(0.046, 0.125),
			v(0.072, 0.052),
			v(0.067, 0),
		]),
		24,
		0.006,
		8,
		false,
	);
	const bar = new T.BoxGeometry(0.145, 0.012, 0.041);
	const links = (["left", "right"] as const).map((side) => {
		const sign = side === "left" ? 1 : -1;
		const hand = body.getObjectByName(side + "_hand")!,
			ankle = body.getObjectByName(side + "_foot")!;
		const grip = rider.bearings[side];
		const iron = new T.Group();
		iron.add(new T.Mesh(bow, brass), new T.Mesh(bar, brass));
		object.add(iron);
		const rein = strap(object, leather, 0.017),
			hanger = strap(object, leather, 0.026);
		const bit = v(),
			palm = v(),
			sole = v();
		const local = (bone: T.Object3D, p: T.Vector3) =>
			object.worldToLocal(bone.localToWorld(p));
		return {
			bit,
			palm,
			sole,
			iron,
			rein,
			hanger,
			set(seat: T.Vector3, motion: Motion) {
				drawn.at("head", mount[side], bit).multiplyScalar(scale);
				local(hand, palm.copy(grip.palm));
				local(ankle, sole.copy(grip.sole));
				iron.position.copy(sole);
				iron.position.y -= 0.006;
				iron.rotation.y = sign * 0.16;
				const tie = seat.clone().add(v(sign * width * 0.58, -0.065, 0.094));
				const hook = iron.position.clone().add(v(0, 0.155));
				hanger.set(tie, hook, sign * 0.058, 0, true);
				const tension = motion[side] ?? 0;
				rein.set(
					bit,
					palm,
					sign * 0.099,
					(0.058 - 0.033 * motion.pace) * (1 - 0.85 * tension),
				);
			},
		};
	});
	return {
		object,
		drawn,
		links,
		pose(
			pose: motion.Pose,
			motion: Motion,
			second: number,
			acting: Pick<PersonNow, "looks" | "feels" | "says"> = {},
			targets: Record<string, T.Vector3> = {},
		) {
			if (body.parent !== object) object.add(body);
			drawn.pose(pose);
			const seat = drawn.at("ribs", mount.seat, v()).multiplyScalar(scale);
			rider.pose(
				{
					at: [0, 0],
					yaw: 0,
					...acting,
					rides: { ...motion, seat: seat.toArray(), width },
				},
				second,
				targets,
			);
			for (const link of links) link.set(seat, motion);
		},
		/** Place horse and performer on the same route, with distances in stage metres. */
		travel(
			now: motion.HorseNow & { going: motion.Going },
			acting: Pick<PersonNow, "looks" | "feels" | "says"> = {},
			targets: Record<string, T.Vector3> = {},
			pull: Pick<Motion, "left" | "right"> = {},
		) {
			const { gait, total, way } = now.going;
			const gone = T.MathUtils.clamp(now.going.gone, 0, total);
			const here = way?.(gone) ?? { x: 0, z: gone, yaw: 0 };
			object.position.set(here.x, 0, here.z);
			object.rotation.set(0, here.yaw, 0);
			// Foot placement is solved in horse metres, not the scaled stage coordinates.
			const going: motion.Going = {
				gait,
				total: total / scale,
				gone: gone / scale,
			};
			if (way)
				going.way = (d) => {
					const p = way(d * scale);
					return { x: p.x / scale, z: p.z / scale, yaw: p.yaw };
				};
			const { phase, calm } = motion.strideAt(going, horse.measures.high);
			this.pose(
				motion.horseAt(horse, { ...now, going }),
				{ gait, phase: phase - Math.floor(phase), pace: calm, ...pull },
				now.second,
				acting,
				targets,
			);
		},
		dispose() {
			object.removeFromParent();
			if (body.parent === object) body.removeFromParent();
			drawn.dispose();
			for (const { rein, hanger } of links) {
				rein.geometry.dispose();
				hanger.geometry.dispose();
			}
			for (const asset of [leather, brass, bow, bar]) asset.dispose();
		},
	};
}
