/**
 * What somebody has on that can be put on them and taken off again. It is drawn of the thing's own meshes, whose corners
 * are laid on them anew for every picture: so it goes with them, and is the same as it was in the hands that it came from.
 */
import {
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	Group,
	Matrix4,
	Mesh,
	type Object3D,
	Quaternion,
	Vector3,
} from "three";
import type { PersonNow, Worn } from "../play";
import type { Fitted, PropDrawn } from "../player";
import type { Acted } from "./act";
import {
	belts,
	bracelets,
	collars,
	type Dressed,
	facing,
	type Laid,
	masks,
	type Model,
	moved,
	pins,
	type Posed,
	type Rig,
	rings,
	sizeOf,
	spectacles,
	type Stance,
	veils,
} from "../people";
import type { Bones } from "./turns";

type State = Omit<NonNullable<PersonNow["wears"]>[number], "what">;
/** Where a thing is on them, in their own frame, as their bones are turned. */
export type Fit = {
	/** Its middle as it comes there out of hands, or goes back into them. */
	at(bones: Bones): Matrix4;
	/** The hem of what is lifted off a face: the place so many metres to their left, and which way is out from them there. */
	hem?(
		bones: Bones,
		much: number,
		aside: number,
	): { at: Vector3; out: Vector3 };
};
/** The same on the stage, as they stand there. */
export function onStage(
	{ at, hem }: Fit,
	{ root, bones, bowed: bows = bones }: Pick<Acted, "root" | "bones" | "bowed">,
	bowed = false,
): Fitted {
	const own = bowed ? bows : bones;
	return {
		at: at(own).premultiply(root),
		...(hem && {
			hem(much, aside) {
				const { at, out } = hem(own, much, aside);
				return {
					at: at.applyMatrix4(root),
					out: out.transformDirection(root),
				};
			},
		}),
	};
}
type Made = Fit & {
	object: Group;
	/** `bones`: what takes a corner of the shape's own stance to where it is, for each of them. */
	set(bones: readonly Matrix4[], state: State): void;
	dispose(): void;
};
type Shape = {
	geometry: BufferGeometry;
	/** From the thing's middle, as it is held. */
	at: Float32Array<ArrayBuffer>;
	normal: Float32Array<ArrayBuffer>;
	index: ArrayLike<number>;
	sheet?: ArrayLike<number>;
	/** What of it is drawn. */
	own: BufferGeometry;
	place: BufferAttribute;
	way: BufferAttribute;
};

/** A place of the shape's own stance taken along with one bone. */
const goingWith = (bones: Bones, name: string, at: Matrix4) => {
	const rest = bones.rest(name).negate();
	return new Matrix4()
		.compose(bones.at(name), bones.turn(name), new Vector3(1, 1, 1))
		.multiply(new Matrix4().makeTranslation(rest))
		.multiply(at);
};
const same = new Matrix4();
const poseOf = (bones: Bones): Posed => ({
	head: goingWith(bones, "head", same),
	chest: goingWith(bones, "spine_3", same),
});

/** The meshes of a thing, their corners from its middle: a shape and the line round it are of one geometry. */
function shapesOf({ object }: PropDrawn) {
	object.updateMatrixWorld(true);
	const back = object.matrixWorld.clone().invert();
	const shapes = new Map<BufferGeometry, Shape>();
	const worn = new Group();
	object.traverse((it) => {
		if (!(it instanceof Mesh)) return;
		const geometry = it.geometry as BufferGeometry;
		let shape = shapes.get(geometry);
		if (!shape) {
			const own = geometry.clone();
			own.applyMatrix4(back.clone().multiply(it.matrixWorld));
			const [place, way] = ["position", "normal"].map((name) => {
				const put = own.getAttribute(name) as BufferAttribute;
				return put.setUsage(DynamicDrawUsage);
			}) as [BufferAttribute, BufferAttribute];
			shape = {
				geometry,
				at: Float32Array.from(place.array),
				normal: Float32Array.from(way.array),
				index: own.getIndex()!.array,
				...(own.hasAttribute("sheet") && {
					sheet: own.getAttribute("sheet").array,
				}),
				own,
				place,
				way,
			};
			shapes.set(geometry, shape);
		}
		const mesh = new Mesh(shape.own, it.material);
		mesh.castShadow = it.castShadow && !shape.sheet;
		mesh.receiveShadow = it.receiveShadow;
		mesh.frustumCulled = false;
		worn.add(mesh);
	});
	return { object: worn, shapes: [...shapes.values()] };
}

const turn = new Quaternion();
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
/** Normals turned as their corners' faces have been. */
function followed(shape: Shape, laid: Float32Array) {
	const [was, now] = [shape.at, laid].map((at) => facing(at, shape.index)) as [
		Float32Array,
		Float32Array,
	];
	const out = shape.normal.slice();
	for (let v = 0; v < out.length; v += 3) {
		turn.setFromUnitVectors(a.fromArray(was, v), b.fromArray(now, v));
		c.fromArray(out, v).applyQuaternion(turn).toArray(out, v);
	}
	return out;
}

/** A corner and its normal taken along by the bones that hold it. */
function held(
	{ at, of, hold }: Laid,
	normal: Float32Array,
	bones: readonly Matrix4[],
	v: number,
) {
	b.set(0, 0, 0);
	c.set(0, 0, 0);
	for (let k = 0; k < 4; k++) {
		const much = hold[v * 4 + k]! / 255;
		if (!much) continue;
		const bone = bones[of[v * 4 + k]!]!;
		b.addScaledVector(a.fromArray(at, v * 3).applyMatrix4(bone), much);
		c.addScaledVector(
			a.fromArray(normal, v * 3).transformDirection(bone),
			much,
		);
	}
}

/** Rigid attachments on the face and the opposite hip from the sword. */
function periodFit(model: Model, rig: Rig, joint: "head" | "hips") {
	const bone = rig.names.indexOf(joint);
	return (
		{ made }: Dressed,
		flat: Float32Array,
		all: readonly Float32Array[],
	): Laid => {
		const place = new Matrix4();
		if (joint === "head") {
			const mark = (name: string) =>
				new Vector3().fromArray(made.at, model.marks[name]! * 3);
			const eye = mark("iris_l").lerp(mark("iris_r"), 0.5);
			const width = mark("earroot_l").distanceTo(mark("earroot_r"));
			const size = Math.max(0.8, Math.min(1.22, width / 0.151));
			place
				.makeScale(size, size, size)
				.setPosition(eye.x, eye.y - 0.024 * size, eye.z - 0.052 * size);
		} else {
			const hips = new Vector3().fromArray(made.joints, bone * 3);
			const belt = hips.lerp(
				new Vector3().fromArray(made.joints, rig.names.indexOf("spine_3") * 3),
				0.3,
			);
			let min = Infinity;
			for (const p of all)
				for (let i = 1; i < p.length; i += 3) min = Math.min(min, p[i]!);
			place
				.makeRotationX(-0.53)
				.setPosition(belt.x - 0.229, belt.y - 0.383 - min, belt.z + 0.047);
		}
		const at = new Float32Array(flat.length),
			of = new Uint8Array((flat.length / 3) * 4),
			hold = new Uint8Array(of.length);
		const p = new Vector3();
		for (let v = 0; v < flat.length / 3; v++) {
			p.fromArray(flat, 3 * v)
				.applyMatrix4(place)
				.toArray(at, 3 * v);
			of[v * 4] = bone;
			hold[v * 4] = 255;
		}
		return { at, of, hold, comes: { bone: joint, at: place } };
	};
}

export function wardrobe(model: Model, rig: Rig) {
	const veil = veils(model, rig);
	const suspended = belts(model, rig, true);
	/** What keeps its shape as it is worn, or is laid into another once. */
	const lays = {
		neck: collars(model, rig),
		nose: masks(model, rig),
		hair: pins(model, rig),
		waist: belts(model, rig),
		quiver: periodFit(model, rig, "hips"),
		noh: periodFit(model, rig, "head"),
		eyes: spectacles(model, rig),
		wrist: bracelets(model, rig),
		finger: rings(model, rig),
	};
	const bone = (name: string) => rig.names.indexOf(name);
	/** In hands a thing is as large as it is; on a child it comes to be as small as they are. */
	const asHeld = ({ person }: Dressed) => 1 / Math.min(1, sizeOf(person));

	/** What goes round a neck, into hair or past a belt. */
	function laidOn(
		dressed: Dressed,
		thing: PropDrawn,
		on: Exclude<Worn, "face">,
	): Made {
		const larger = asHeld(dressed);
		const { object, shapes } = shapesOf(thing);
		if (on === "eyes")
			object.traverse((it) => {
				if (it instanceof Mesh) it.castShadow = false;
			});
		const all = shapes.map(({ at }) => at);
		const parts = shapes.map((shape) => {
			const laid = thing.wears?.slung
				? suspended(dressed, shape.at, all)
				: on === "nose"
					? lays.nose(dressed, shape.at, all, thing.wears?.nose)
					: lays[on](dressed, shape.at, all);
			return { shape, laid, normal: followed(shape, laid.at) };
		});
		// (All of it comes there as one, by what there is the most of.)
		const { comes } = parts.reduce((one, it) =>
			it.shape.at.length > one.shape.at.length ? it : one,
		).laid;
		const flat = new Vector3();
		return {
			object,
			at: (bones) => goingWith(bones, comes.bone, comes.at),
			set(bones, { laid: much }) {
				const from = bones[bone(comes.bone)]!.clone().multiply(comes.at);
				for (const { shape, laid, normal } of parts) {
					for (let v = 0; v < shape.at.length / 3; v++) {
						held(laid, normal, bones, v);
						if (much < 1) {
							b.lerp(
								flat
									.fromArray(shape.at, v * 3)
									.multiplyScalar(larger)
									.applyMatrix4(from),
								1 - much,
							);
							flat.fromArray(shape.normal, v * 3).transformDirection(from);
							c.lerp(flat, 1 - much);
						}
						shape.place.setXYZ(v, b.x, b.y, b.z);
						c.normalize();
						shape.way.setXYZ(v, c.x, c.y, c.z);
					}
					shape.place.needsUpdate = shape.way.needsUpdate = true;
				}
			},
			dispose() {
				for (const { own } of shapes) own.dispose();
			},
		};
	}

	/** What goes over a head, and before the face. */
	function onFace(dressed: Dressed, thing: PropDrawn): Made {
		const { object, shapes } = shapesOf(thing);
		const cloth = shapes.flatMap((shape) =>
			shape.sheet ? [{ ...shape, sheet: shape.sheet }] : [],
		);
		let fore = 0;
		for (const { sheet } of cloth)
			for (let i = 1; i < sheet.length; i += 2)
				fore = Math.max(fore, sheet[i]!);
		if (!fore) throw new RangeError("a thing before a face has to be a sheet");
		// (It goes with their head where that is left out of a picture: ../../../src/stages/actors.ts.)
		object.traverse((it) => {
			if (it instanceof Mesh)
				for (const one of [it.material].flat()) one.userData.onHead = true;
		});
		const own = veil(dressed, { low: thing.wears!.low ?? 0, fore });
		const { comes, over, outward } = own;
		const much = asHeld(dressed);
		const folded = cloth.map(({ at }) => at.map((it) => it * much));
		return {
			object,
			at: (bones) => goingWith(bones, comes.bone, comes.at),
			hem(bones, much, aside) {
				const posed = poseOf(bones);
				const at = over(posed)(aside, fore, much);
				return { at, out: outward(posed, at) };
			},
			set(bones, state) {
				const posed = {
					head: bones[bone("head")]!,
					chest: bones[bone("spine_3")]!,
				};
				for (const [i, { sheet, index, place, way }] of cloth.entries()) {
					const into = place.array as Float32Array;
					own.hangs(posed, folded[i]!, sheet, state, into);
					(way.array as Float32Array).set(facing(into, index));
					place.needsUpdate = way.needsUpdate = true;
				}
			},
			dispose() {
				for (const { own } of shapes) own.dispose();
			},
		};
	}

	/** What one person may have on. Its meshes are to go into the same group as they, in their own frame. */
	return (dressed: Dressed) => {
		/** By what is drawn of it: a thing is told to a child in larger numbers (./small.ts), and is the same one. */
		const all = new Map<Object3D, Made>();
		const object = new Group();
		const drop = (thing: Object3D, made: Made) => {
			made.object.removeFromParent();
			made.dispose();
			all.delete(thing);
		};
		return {
			object,
			/** Has these made, and lets go of all others. */
			fits(things: readonly PropDrawn[]) {
				for (const [thing, made] of all)
					if (!things.some(({ object }) => object === thing)) drop(thing, made);
				for (const thing of things) {
					if (!thing.wears) throw new RangeError("nobody can have that on");
					if (!all.has(thing.object)) {
						const { on } = thing.wears;
						const made =
							on === "face"
								? onFace(dressed, thing)
								: laidOn(dressed, thing, on);
						all.set(thing.object, made);
						object.add(made.object);
					}
					// (All of it is to be seen as it is got ready.)
					all.get(thing.object)!.object.visible = true;
				}
			},
			of(thing: PropDrawn): Fit {
				const made = all.get(thing.object);
				if (!made) throw new RangeError("it has not been fitted to them");
				return made;
			},
			/** Has them wear just these. */
			set(
				wears: PersonNow["wears"],
				prop: (name: string) => PropDrawn,
				joints: Float32Array,
				stance: Stance,
			) {
				for (const { object } of all.values()) object.visible = false;
				if (!wears) return;
				const bones = moved(rig, joints, stance);
				for (const { what, ...state } of wears) {
					const made = all.get(prop(what).object);
					if (!made) throw new RangeError(`${what} has not been fitted`);
					made.object.visible = true;
					made.set(bones, state);
				}
			},
			dispose() {
				for (const [thing, made] of all) drop(thing, made);
			},
		};
	};
}
