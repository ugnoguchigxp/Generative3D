/** A posed hand exhibit. The plates use orthographic silhouettes of the visible model's own meshes. */
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ring } from "../../src/things/ring";
import { limbs, type Asked } from "./limb";
import { shaped } from "./shapes";

const fingers = ["thumb", "index", "middle", "ring", "pinky"] as const;
const up = new T.Vector3(0, 1, 0);
const dorsal = new T.Vector3(0, 0, 1);
const wristHeight = 0.014;

/** Read the posed skin once. The rest of the forearm is below the exhibit's tabletop. */
function skinOf(root: T.Group) {
	const source = root.children[0]!.children.find(
		(it): it is T.SkinnedMesh =>
			it instanceof T.SkinnedMesh &&
			it.material instanceof T.MeshLambertMaterial &&
			it.geometry.hasAttribute("rest"),
	);
	if (!source) throw new Error("The shared arm has no skin surface");
	const { skinIndex, skinWeight } = source.geometry.attributes;
	const ringBones = new Set(
		source.skeleton.bones.flatMap(({ name }, i) =>
			name.startsWith("left_hand_ring_") ? [i] : [],
		),
	);
	const onRingFinger = (vertex: number) => {
		let weight = 0;
		for (let i = 0; i < 4; i++)
			if (ringBones.has(skinIndex!.getComponent(vertex, i)))
				weight += skinWeight!.getComponent(vertex, i);
		return weight > 0.5;
	};
	const baked = new Map<number, T.Vector3>();
	const at = (i: number) => {
		let point = baked.get(i);
		if (!point) {
			point = source
				.getVertexPosition(i, new T.Vector3())
				.applyMatrix4(source.matrixWorld);
			baked.set(i, point);
		}
		return point;
	};
	const positions: number[] = [];
	const ringFaces: T.Vector3[][] = [];
	const index = source.geometry.index!;
	for (let i = 0; i < index.count; i += 3) {
		const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
		const triangle = face.map(at);
		if (triangle.some(({ y }) => y >= -wristHeight - 0.005))
			for (const { x, y, z } of triangle) positions.push(x, y, z);
		if (face.every(onRingFinger)) ringFaces.push(triangle);
	}
	const raw = new T.BufferGeometry().setAttribute(
		"position",
		new T.Float32BufferAttribute(positions, 3),
	);
	const geometry = mergeVertices(raw, 0.000005);
	raw.dispose();
	geometry.computeVertexNormals();
	return { geometry, ringFaces };
}

/** Cross the finger skin at the band and its edges, in the local axes of the ring. */
function fitBand(
	triangles: readonly (readonly T.Vector3[])[],
	centre: T.Vector3,
	axis: T.Vector3,
	side: T.Vector3,
	back: T.Vector3,
	wide: number,
) {
	const section: T.Vector2[] = [];
	for (const face of triangles) {
		const from = face.map((p) => p.clone().sub(centre));
		const levels = from.map((p) => p.dot(axis));
		for (const offset of [-wide / 2, 0, wide / 2])
			for (let i = 0; i < 3; i++) {
				const j = (i + 1) % 3;
				const a = levels[i]!,
					b = levels[j]!;
				if (a < offset === b < offset) continue;
				const p = from[i]!.clone().lerp(from[j]!, (offset - a) / (b - a));
				section.push(new T.Vector2(p.dot(side), p.dot(back)));
			}
	}
	if (section.length === 0)
		throw new Error("The band misses the shared ring finger");
	const bounds = new T.Box2().setFromPoints(section);
	const middle = bounds.getCenter(new T.Vector2());
	const radius = bounds.getSize(new T.Vector2()).multiplyScalar(0.5);
	const fit = Math.max(
		...section.map((p) => p.clone().sub(middle).divide(radius).length()),
	);
	centre.addScaledVector(side, middle.x).addScaledVector(back, middle.y);
	return radius.multiplyScalar(fit).addScalar(0.00024);
}

/** An explanatory bone with thickened ends and a thinner shaft, leaving a gap at each joint. */
function boneBetween(from: T.Vector3, to: T.Vector3, radius: number) {
	const way = to.clone().sub(from);
	const long = way.length();
	const profile = [
		[0, 0.04],
		[0.74, 0.06],
		[1, 0.16],
		[0.69, 0.33],
		[0.57, 0.55],
		[0.69, 0.73],
		[0.88, 0.84],
		[0.56, 0.93],
		[0, 0.96],
	] as const;
	const shape = new T.LatheGeometry(
		profile.map(([wide, at]) => new T.Vector2(wide * radius, at * long)),
		12,
	);
	shape.rotateY(Math.PI / 12);
	shape.scale(1, 1, 0.8);
	shape.applyQuaternion(
		new T.Quaternion().setFromUnitVectors(up, way.normalize()),
	);
	shape.translate(from.x, from.y, from.z);
	return shape;
}

function shadowOf(object: T.Object3D) {
	const path = new Path2D();
	object.traverse((mesh) => {
		if (!(mesh instanceof T.Mesh)) return;
		const { index } = mesh.geometry;
		const position = mesh.geometry.getAttribute("position");
		const points = Array.from({ length: position.count }, (_, i) =>
			new T.Vector3()
				.fromBufferAttribute(position, i)
				.applyMatrix4(mesh.matrixWorld),
		);
		const corner = (i: number) => points[index ? index.getX(i) : i]!;
		for (let i = 0; i < (index?.count ?? position.count); i += 3) {
			const a = corner(i),
				b = corner(i + 1),
				c = corner(i + 2);
			if ((b.x - a.x) * (c.y - a.y) <= (b.y - a.y) * (c.x - a.x)) continue;
			path.moveTo(a.x, a.y);
			path.lineTo(b.x, b.y);
			path.lineTo(c.x, c.y);
			path.closePath();
		}
	});
	return path;
}

/** The wrist rests just above the table, fingers point up, and the back of the left hand faces +Z. */
export async function radiographicHand(asked: Asked) {
	const limb = (await limbs())(asked, "left");
	limb.pose(shaped("open", limb.hand, "left"));
	limb.root.updateMatrixWorld(true);
	const joint = (name: string) =>
		limb.root
			.getObjectByName(`left_hand${name}`)!
			.getWorldPosition(new T.Vector3());
	const { geometry, ringFaces } = skinOf(limb.root);
	const skin = new T.Mesh(
		geometry,
		new T.MeshStandardMaterial({ color: 0xc08e78, roughness: 0.73 }),
	);
	const wrist = joint("");
	const joints = fingers.map((finger) =>
		[1, 2, 3, 4].map((i) => joint(`_${finger}_${i}`)),
	);
	limb.dispose();

	const skeleton = new T.Group();
	const ivory = new T.MeshStandardMaterial({
		color: 0xe0d3b6,
		roughness: 0.74,
	});
	const bone = (from: T.Vector3, to: T.Vector3, radius: number) =>
		skeleton.add(new T.Mesh(boneBetween(from, to, radius), ivory));
	for (const [i, [base, middle, end, tip]] of joints.entries()) {
		if (i !== 0)
			bone(wrist.clone().lerp(base!, 0.19), base!, 0.0048 - i * 0.00031);
		const radius = [0.0051, 0.0048, 0.005, 0.0044, 0.0038][i]!;
		bone(base!, middle!, radius);
		bone(middle!, end!, radius * 0.84);
		bone(end!, tip!, radius * 0.7);
	}
	// The distal radius and ulna end at the wrist, beneath the cluster of carpal bones.
	for (const [x, r] of [
		[-0.012, 0.009],
		[0.012, 0.006],
	] as const)
		bone(
			new T.Vector3(x, -wristHeight, 0),
			new T.Vector3(x * 0.83, 0.005, 0),
			r,
		);
	for (const [x, y, z] of [
		[-0.012, 0.009, -0.001],
		[0, 0.008, 0],
		[0.011, 0.011, 0],
		[-0.007, 0.018, 0],
		[0.005, 0.018, 0.002],
	] as const) {
		const piece = new T.Mesh(new T.SphereGeometry(0.006, 10, 6), ivory);
		piece.scale.set(1, 0.76, 0.75);
		piece.position.set(x, y, z);
		skeleton.add(piece);
	}

	const bands = new T.Group();
	const [knuckle, next] = joints[3]!;
	const axis = next!.clone().sub(knuckle!).normalize();
	const side = new T.Vector3().crossVectors(axis, dorsal).normalize();
	const back = new T.Vector3().crossVectors(side, axis);
	const basis = new T.Matrix4().makeBasis(side, axis, back);
	const centre = new T.Vector3();
	const innerSize = 0.016;
	for (const [along, wide, color] of [
		[0.39, 0.0036, 0xc19b5e],
		[0.72, 0.0028, 0xd0af75],
	] as const) {
		const at = knuckle!.clone().lerp(next!, along);
		const radius = fitBand(ringFaces, at, axis, side, back, wide);
		const { shape } = ring({ size: innerSize, wide, stone: "none" }).parts[0]!;
		const model = new T.BufferGeometry()
			.setAttribute("position", new T.BufferAttribute(shape.position, 3))
			.setAttribute("normal", new T.BufferAttribute(shape.normal!, 3))
			.setIndex(new T.BufferAttribute(shape.index, 1));
		model.translate(0, -wide / 2, 0);
		const band = new T.Mesh(
			model,
			new T.MeshStandardMaterial({ color, metalness: 0.61, roughness: 0.24 }),
		);
		band.scale.set(radius.x / (innerSize / 2), 1, radius.y / (innerSize / 2));
		band.position.copy(at);
		band.quaternion.setFromRotationMatrix(basis);
		bands.add(band);
		centre.addScaledVector(at, 0.5);
	}

	const object = new T.Group();
	const wristOrigin = new T.Group();
	wristOrigin.position.y = wristHeight;
	wristOrigin.add(skin, skeleton, bands);
	object.add(wristOrigin);
	object.updateMatrixWorld(true);
	const palm = {
		flesh: shadowOf(skin),
		bone: shadowOf(skeleton),
		ring: shadowOf(bands),
	};
	return {
		object,
		palm,
		ringCentre: centre.add(wristOrigin.position),
		show(alpha: number, rings: boolean) {
			const seeThrough = alpha < 1;
			if (skin.material.transparent !== seeThrough) {
				skin.material.transparent = seeThrough;
				skin.material.needsUpdate = true;
			}
			skin.material.opacity = alpha;
			skin.material.depthWrite = !seeThrough;
			skeleton.visible = seeThrough;
			bands.visible = rings;
		},
		dispose() {
			object.traverse((it) => {
				if (it instanceof T.Mesh) it.geometry.dispose();
			});
			for (const it of bands.children)
				(
					it as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
				).material.dispose();
			skin.material.dispose();
			ivory.dispose();
		},
	};
}
