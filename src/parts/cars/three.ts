/**
 * Cars for a three.js scene, all of them made by ../../algorithms/car and none from a file. Metres, the front at +z, the
 * ground at y = 0. What turns hangs on a group with the name of its joint: `roll` goes along, `open` opens a door.
 */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	FrontSide,
	Group,
	Mesh,
	MeshPhysicalMaterial,
	Vector3,
} from "three";
import {
	car,
	stuffs,
	type Car,
	type CarName,
	type Paint,
	type StuffName,
} from "../../algorithms/car";
import { carLooks, carPaints } from "./kinds";

export type CarMaterials = Record<StuffName, MeshPhysicalMaterial>;
/** The materials of one colour, shared by every car made with them: give them back with `disposeCarMaterials`. */
export function carMaterials(paint: Paint): CarMaterials {
	return Object.fromEntries(
		stuffs.map((stuff) => {
			const look = carLooks[stuff];
			const painted = stuff === "paint";
			// (Light and warm colours are plain ones: there are no flakes in them.)
			const plain = ["white", "cream", "yellow", "sand", "black"].includes(
				paint,
			);
			const own = new MeshPhysicalMaterial({
				color: new Color(painted ? carPaints[paint] : look.colour),
				roughness: look.rough,
				metalness: painted && plain ? 0 : (look.metal ?? 0),
				clearcoat: look.coat ?? 0,
				clearcoatRoughness: 0.04,
				transparent: look.hides !== undefined,
				opacity: look.hides ?? 1,
				depthWrite: look.hides === undefined,
				side: look.both ? DoubleSide : FrontSide,
			});
			if (look.glow) {
				own.emissive.set(look.colour);
				own.emissiveIntensity = look.glow;
			}
			own.name = stuff;
			return [stuff, own];
		}),
	) as CarMaterials;
}
export function disposeCarMaterials(materials: CarMaterials) {
	for (const own of Object.values(materials)) own.dispose();
}

/** One car as three.js has it. */
export type SceneCar = {
	group: Group;
	/** What came of what was asked for. */
	made: Car;
	/** Turns its wheels as far as they do when it has gone so many metres. */
	roll(metres: number): void;
	/** Opens a door, a lid or a bed that tips: 0 shut, 1 as far as it goes. */
	open(joint: string, share: number): void;
	/** Gives its shapes back; the materials are shared, and stay. */
	dispose(): void;
};
export function sceneCar(
	name: CarName,
	materials: CarMaterials,
	changes: Parameters<typeof car>[1] = {},
	seed = 0,
	detail = 2,
): SceneCar {
	const made = car(name, changes, seed, detail);
	const group = new Group();
	group.name = name;
	const joints = new Map(
		made.joints.map((joint) => {
			const own = new Group();
			own.name = joint.name;
			own.position.set(...joint.at);
			group.add(own);
			return [joint.name, { own, joint }] as const;
		}),
	);
	const shapes = made.parts.map(({ name, stuff, shape, on }) => {
		const geometry = new BufferGeometry();
		geometry.setAttribute(
			"position",
			new BufferAttribute(Float32Array.from(shape.position), 3),
		);
		geometry.setAttribute(
			"normal",
			new BufferAttribute(Float32Array.from(shape.normal), 3),
		);
		geometry.setIndex(shape.index);
		const mesh = new Mesh(geometry, materials[stuff]);
		mesh.name = name;
		const clear = materials[stuff].transparent;
		mesh.castShadow = !clear;
		mesh.receiveShadow = !clear;
		if (clear) mesh.renderOrder = 2;
		const turning = on === undefined ? undefined : joints.get(on);
		if (turning) {
			const [x, y, z] = turning.joint.at;
			geometry.translate(-x, -y, -z);
			turning.own.add(mesh);
		} else group.add(mesh);
		return geometry;
	});
	const line = new Vector3();
	const set = (name: string, by: number) => {
		const it = joints.get(name);
		if (!it)
			throw new RangeError(
				`${name} is no joint of it; there are ${[...joints.keys()].join(", ")}`,
			);
		line.set(...it.joint.about);
		if (it.joint.slides)
			it.own.position.set(...it.joint.at).addScaledVector(line, by);
		else it.own.quaternion.setFromAxisAngle(line, by);
	};
	return {
		group,
		made,
		roll(metres) {
			for (const { name, roll, at } of made.joints)
				if (roll) set(name, metres / at[1]);
		},
		open(name, share) {
			const most = made.joints.find((joint) => joint.name === name)?.most ?? 0;
			set(name, most * Math.min(1, Math.max(0, share)));
		},
		dispose() {
			for (const shape of shapes) shape.dispose();
		},
	};
}
