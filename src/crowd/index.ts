/** A whole crowd in one draw. The same acting instructions as for a speaking part,
 * with the option of sharing repeated motion across everyone of one build. */
import {
	Bone,
	DetachedBindMode,
	Matrix4,
	Quaternion,
	Skeleton,
	SkinnedMesh,
	Vector3,
} from "three";
import type { PersonNow } from "../play";
import {
	horseAt,
	placeIn,
	strideAt,
	type Going,
} from "../algorithms/horse/motion";
import type { Around } from "../player";
import { painted } from "../props/cel";
import type { Model } from "../people/model";
import { acting, type Acted } from "../acting/act";
import type { Built } from "../acting/built";
import { largeBody, scaledStage } from "../acting/giants";
import { carryArms, carryOf } from "./carry";
import { type Extra, type Member, members } from "./people";
import { joints, skinOfCrowd } from "./shape";
import {
	horseBones,
	horseIndex,
	horseRest,
	seat,
	seatWidth,
	steed,
} from "./steed";

export type { Extra };
const absent = (name: string): never => {
	throw Error("Missing stage target: " + name);
};
const floor: Around = {
	groundAt: () => 0,
	seen: absent,
	prop: absent,
	lying: absent,
	worn: absent,
	reach: absent,
	stature: absent,
	facing: absent,
	sits: () => false,
	feels: () => undefined,
};
const zero = new Quaternion(),
	unit = new Vector3(1, 1, 1);
type Posture = { at: Vector3; yaw: Quaternion; turns: Quaternion[] };
type Frame = Posture & { horse?: Posture };
type Now = PersonNow & { going?: Going };
function ride(now: Now, second: number, stage: Around, seed: number) {
	const {
		at: [x, z],
		walk,
	} = now;
	// Select one stride for the whole path, including acceleration and braking.
	const speed =
		walk?.way.reduce((fast, step) => Math.max(fast, step.pace), 0) ?? 0;
	const going =
		now.going ??
		(walk && {
			gait: speed > 4.5 ? "canter" : speed > 2 ? "trot" : "walk",
			gone: walk.gone,
			total: walk.way.at(-1)!.gone,
		});
	const pose = horseAt(steed, { second, seed, acts: [], going, rests: 0 });
	const stride = going && strideAt(going, steed.measures.high);
	const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), now.yaw);
	const horse = {
		at: horseRest("pelvis")
			.add(new Vector3(...pose.root))
			.applyQuaternion(yaw)
			.add(new Vector3(x, stage.groundAt(x, z), z)),
		yaw,
		turns: horseBones.map(({ name }) =>
			pose.turns[name] ? new Quaternion(...pose.turns[name]) : zero,
		),
	};
	const rides = {
		seat: placeIn(steed.skeleton, pose, "ribs", seat),
		width: seatWidth,
		phase: stride?.phase ?? 0,
		pace: stride?.calm ?? 0,
		gait: going?.gait,
	};
	return { horse, rides };
}
/** Lay a hand on a fixed piece of scenery while sampling a loop, in the actor's own frame. */
export type Adjust = (built: Built, pose: Acted, second: number) => void;
function performanceOf({ built, scale, look }: Member) {
	const act = acting(built);
	const carry = look.free ? undefined : carryOf(look.equipment);
	const small = scale === 1 ? undefined : scaledStage(scale);
	const hips = new Vector3().fromArray(
		built.joints,
		3 * built.rig.names.indexOf("hips"),
	);
	return (
		now: Now,
		second: number,
		stage: Around,
		adjust?: Adjust,
		seed = look.seed,
	): Frame => {
		const pair = look.mounted ? ride(now, second, stage, seed) : undefined;
		if (pair) now = { ...now, walk: undefined, rides: pair.rides };
		const pose = small
			? act(...small(now, second, stage))
			: act(now, second, stage);
		adjust?.(built, pose, second);
		if (carry) carryArms(built, pose.bones, carry, look.mounted);
		const { stance, root } = pose;
		return {
			horse: pair?.horse,
			at: hips
				.clone()
				.add(stance.hips)
				.applyMatrix4(root)
				.multiplyScalar(scale),
			yaw: new Quaternion().setFromRotationMatrix(root),
			turns: joints.map((name) => stance.turns.get(name) ?? zero),
		};
	};
}
type Place = readonly [x: number, y: number, z: number];
/** Of a loop of so many frames on foot all are solved before it is seen. */
const SHORT = 64;

/** Posed bones are local to the crowd. Their world matrices are filled directly, so no
 * tree traversal or matrix inversion per spectator is needed by the renderer. */
export function makeCrowd(model: Model, extras: readonly Extra[]) {
	const horseBase = extras.length * joints.length;
	const total = extras.reduce(
		(n, it) => n + (it.mount === "horse" ? horseBones.length : 0),
		horseBase,
	);
	if (!extras.length || total > 65536)
		throw new RangeError("Crowd does not fit one skin");
	const people = members(model, extras);
	const bones: Bone[] = [],
		inverses: Matrix4[] = [];
	const world = new Matrix4(),
		offset = new Vector3(),
		turn = new Quaternion();
	// Keep the original human joint indices, then append only the horses present.
	function bind(
		first: number,
		rest: { at: Vector3; parent: number }[],
		size: Vector3,
	) {
		const links = rest.map(({ at, parent }, j) => {
			const bone = new Bone();
			bones[first + j] = bone;
			inverses[first + j] = new Matrix4().makeTranslation(-at.x, -at.y, -at.z);
			return {
				matrix: bone.matrixWorld,
				parent: parent < 0 ? world : bones[first + parent]!.matrixWorld,
				delta: parent < 0 ? new Vector3() : at.clone().sub(rest[parent]!.at),
			};
		});
		return (place: Matrix4, a: Posture, b: Posture, t: number) => {
			world
				.compose(
					offset.lerpVectors(a.at, b.at, t),
					turn.slerpQuaternions(a.yaw, b.yaw, t),
					size,
				)
				.premultiply(place);
			for (let j = 0; j < links.length; j++) {
				const { matrix, parent, delta } = links[j]!;
				turn.slerpQuaternions(a.turns[j]!, b.turns[j]!, t);
				matrix.compose(delta, turn, unit).premultiply(parent);
			}
		};
	}
	let nextHorse = horseBase;
	const players = people.map((person, i) => {
		const { built, scale } = person;
		const { names, parents } = built.rig;
		const rest = (j: number) => new Vector3().fromArray(built.joints, 3 * j);
		const drawPerson = bind(
			i * joints.length,
			joints.map((name) => {
				const j = names.indexOf(name),
					up = parents[j]!,
					at = rest(j);
				return { at, parent: up < 0 ? -1 : joints.indexOf(names[up]!) };
			}),
			new Vector3(scale, scale, scale),
		);
		const drawHorse = person.look.mounted
			? bind(
					nextHorse,
					horseBones.map(({ name, of }) => ({
						at: horseRest(name),
						parent: of ? horseIndex(of) : -1,
					})),
					unit,
				)
			: undefined;
		if (drawHorse) nextHorse += horseBones.length;
		let act: ReturnType<typeof performanceOf> | undefined;
		return {
			person,
			act: (
				now: Now,
				t: number,
				around: Around,
				adjust?: Adjust,
				seed?: number,
			) => (act ??= performanceOf(person))(now, t, around, adjust, seed),
			draw(place: Matrix4, a: Frame, b = a, t = 0) {
				drawPerson(place, a, b, t);
				drawHorse?.(place, a.horse!, b.horse!, t);
			},
		};
	});
	const geo = skinOfCrowd(people);
	const material = painted({ shade: [0.54, 0.5, 0.52] });
	const object = new SkinnedMesh(geo, material);
	object.bindMode = DetachedBindMode;
	object.bind(new Skeleton(bones, inverses), new Matrix4());
	object.frustumCulled = false;
	const place = new Matrix4();
	return {
		object,
		/** Where a bone of one of them is just now, in the crowd's own frame; and what they are measured by. */
		boneOf: (i: number, name: string) =>
			bones[i * joints.length + joints.indexOf(name)]!.matrixWorld,
		builtOf: (i: number) => people[i]!.built,
		body(i: number) {
			const { built, scale } = people[i]!;
			return largeBody(built.body, scale);
		},
		/** Exact pose at a time on the stage, including paths, ground contact and looking at marks. */
		pose(i: number, now: Now, second: number, around: Partial<Around> = {}) {
			const player = players[i]!;
			player.draw(
				place.identity(),
				player.act(now, second, { ...floor, ...around }),
			);
		},
		/** A loop on level ground, relative to a local origin. Interpolate joints, never vertices.
		 * For different paths, seats or targets, use pose or a separate loop. */
		cycle(
			seconds: number,
			samples: number,
			now: (t: number) => Now,
			around: Partial<Around> = {},
			adjust?: Adjust,
		) {
			if (
				!Number.isFinite(seconds) ||
				seconds <= 0 ||
				!Number.isInteger(samples) ||
				samples < 2
			)
				throw RangeError("Invalid cycle");
			const stage = { ...floor, ...around };
			// Different uniforms may share a gait and hand positions, but a rifle and a spear cannot.
			const clips = new Map<Built, Map<string, (j: number) => Frame>>();
			return (i: number, at: Place, yaw: number, second: number) => {
				const player = players[i]!,
					{ built, look } = player.person;
				const key =
					(look.mounted ? "horse:" : "") + (carryOf(look.equipment) ?? "bare");
				let poses = clips.get(built);
				if (!poses) clips.set(built, (poses = new Map()));
				let sample = poses.get(key);
				if (!sample) {
					const frames: Frame[] = [];
					sample = (j: number) => {
						const t = (seconds * j) / samples;
						// Ear and tail motion in a shared loop must not depend
						// on which rider happens to request the loop first.
						return (frames[j] ??= player.act(now(t), t, stage, adjust, 17));
					};
					// A cavalry pass may span many strides. Solve only the frames
					// visited, including a direct seek into the middle of a pass.
					// (Nor are all of a long one on foot.)
					if (!look.mounted && samples <= SHORT)
						for (let j = 0; j < samples; j++) sample(j);
					poses.set(key, sample);
				}
				const u =
					((((second % seconds) + seconds) % seconds) * samples) / seconds;
				const k = Math.floor(u);
				player.draw(
					place.makeRotationY(yaw).setPosition(...at),
					sample(k % samples),
					sample((k + 1) % samples),
					u - k,
				);
			};
		},
		dispose() {
			object.skeleton.dispose();
			geo.dispose();
			material.dispose();
		},
	};
}
