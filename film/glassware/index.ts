import {
	BufferAttribute,
	BufferGeometry,
	Group,
	Mesh,
	Sphere,
	Vector3,
} from "three";
import type { Mesh as Shape } from "../../src/algorithms/mesh";
import {
	glassShape,
	nominalMl,
	type GlassKind,
	type TubeSize,
} from "../../src/things/kit/glassware";
import { unit } from "../../src/algorithms/vector";
import { paintOf } from "../counting/kit";
import { contents, type Impact, type Liquid } from "./liquid";
import { glassMaterial, corkMaterial } from "./materials";
import { printing } from "./printing";

function geometry({ position, normal, index }: Shape) {
	const geo = new BufferGeometry();
	geo.setAttribute("position", new BufferAttribute(position, 3));
	geo.setAttribute("normal", new BufferAttribute(normal, 3));
	geo.setIndex(new BufferAttribute(index, 1));
	return geo;
}

export { pour } from "./pour";

type Options = TubeSize & {
	capacityMl?: number;
	glass?: "clear" | "amber";
	graduations?: boolean;
	stoppered?: boolean;
};
function make(sizes: Parameters<typeof glassShape>[0], graduations: boolean) {
	const shape = glassShape(sizes);
	const closure = shape.cap ?? shape.cork;
	const shell = geometry(shape.glass);
	const outside = new Uint8Array(shape.glass.position.length / 3);
	outside.fill(1, 0, shape.outerVertices);
	shell.setAttribute("surface", new BufferAttribute(outside, 1));
	// Equal sort centres keep the two halves and the contents together in the
	// transparent queue, including when another bottle is behind this one.
	shell.boundingSphere = new Sphere(
		new Vector3(0, shape.height / 2, 0),
		Math.hypot(shape.height / 2, shape.radius * 1.4),
	);
	return {
		shape,
		shell,
		print: graduations ? printing(shape) : undefined,
		plug: closure ? geometry(closure) : undefined,
		users: 0,
	};
}
const shared = new Map<string, ReturnType<typeof make>>();

/** The vessel's parent may be animated after the amount has been set.
 * Update the mesh before Three collects transparent objects for drawing. */
class VesselRoot extends Group {
	refresh?: () => void;
	override updateMatrixWorld(force?: boolean) {
		super.updateMatrixWorld(force);
		this.refresh?.();
	}
}

/** Pose root, set the volume in mL at any time, then dispose. */
export function glassware(
	kind: GlassKind,
	{
		capacityMl = kind === "testTube" ? undefined : nominalMl(kind),
		diameter,
		high,
		wall: thickness,
		rim,
		cap,
		glass = "clear",
		graduations = true,
		stoppered = true,
	}: Options = {},
) {
	const sizes = { kind, capacityMl, diameter, high, wall: thickness, rim, cap };
	const key = JSON.stringify({ ...sizes, graduations });
	const asset = shared.get(key) ?? make(sizes, graduations);
	shared.set(key, asset);
	asset.users++;
	const { shape, shell, plug, print } = asset;
	const root = new VesselRoot();
	const wall = (front: boolean) =>
		new Mesh(shell, glassMaterial(shape, front, glass === "amber", print));
	// Three breaks equal-depth ties by object ID, in construction order.
	const back = wall(false);
	const liquid = contents(shape);
	liquid.mesh.geometry.boundingSphere = shell.boundingSphere;
	const front = wall(true);
	root.add(back, liquid.mesh, front);
	const stopper =
		plug &&
		new Mesh(
			plug,
			cap && cap !== "none"
				? paintOf(cap)
				: corkMaterial(shape.mm, shape.height),
		);
	if (stopper) {
		if (shape.cap) {
			stopper.name = "cap";
			stopper.castShadow = stopper.receiveShadow = true;
		}
		stopper.visible = stoppered;
		root.add(stopper);
	}
	// Pull the horizontal plane back through the entire transform, including
	// any non-uniform scaling used to fit the prop to the set.
	function up() {
		const m = root.matrixWorld.elements;
		return unit([m[1], m[5], m[9]]);
	}
	const sealed = () =>
		stopper?.parent === root &&
		stopper.visible &&
		(!shape.cap ||
			(stopper.position.lengthSq() < 1e-14 &&
				stopper.quaternion.x === 0 &&
				stopper.quaternion.z === 0));
	root.refresh = () => liquid.refresh(up(), sealed());
	let released = false;
	return {
		root,
		shape,
		stopper,
		get sealed() {
			return sealed();
		},
		capacityMl: shape.capacityMl,
		height: shape.height,
		radius: shape.radius,
		marks: shape.marks.map(({ ml, y, major }) => ({ ml, y, major })),
		heightAt: shape.measure.heightAt,
		volumeAt: (y: number) => shape.measure.section(y).ml,
		get retainedMl() {
			root.updateWorldMatrix(true, false);
			return liquid.limit(up(), sealed());
		},
		set(ml: number, appearance?: Liquid, impact?: Impact) {
			// The incoming stream is behind the graduations on the near wall.
			root.updateWorldMatrix(true, false);
			front.renderOrder = impact ? 2 : 0;
			return liquid.set(ml, appearance, up(), sealed(), impact);
		},
		dispose() {
			if (released) return;
			released = true;
			root.refresh = undefined;
			root.removeFromParent();
			back.material.dispose();
			front.material.dispose();
			stopper?.removeFromParent();
			stopper?.material.dispose();
			liquid.dispose();
			if (--asset.users === 0) {
				shared.delete(key);
				shell.dispose();
				plug?.dispose();
				print?.dispose();
			}
		},
	};
}
