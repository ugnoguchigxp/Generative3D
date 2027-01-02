import { Document, NodeIO, type vec3 } from "@gltf-transform/core";
import { BoxGeometry, CylinderGeometry, type BufferGeometry } from "three";
import { bodies, radius, type Run, wheelbase } from "./car";

// A view of the colliders, in metres. Replace a node's mesh without changing its tracks.
export async function vehicleGlb(run: Run) {
	const doc = new Document();
	const buffer = doc.createBuffer();
	const scene = doc.createScene("Drive");
	doc.getRoot().setDefaultScene(scene);
	const anim = doc.createAnimation(run.engine);
	const times = doc
		.createAccessor()
		.setType("SCALAR")
		.setArray(new Float32Array(run.frames.map((f) => f.t)))
		.setBuffer(buffer);
	const mesh = (name: string, g: BufferGeometry, rgb: vec3) => {
		const primitive = doc.createPrimitive().setMaterial(
			doc
				.createMaterial(name)
				.setBaseColorFactor([...rgb, 1])
				.setMetallicFactor(0)
				.setRoughnessFactor(0.68),
		);
		for (const attr of ["position", "normal"]) {
			primitive.setAttribute(
				attr.toUpperCase(),
				doc
					.createAccessor()
					.setType("VEC3")
					.setBuffer(buffer)
					.setArray(new Float32Array(g.getAttribute(attr).array)),
			);
		}
		primitive.setIndices(
			doc
				.createAccessor()
				.setType("SCALAR")
				.setBuffer(buffer)
				.setArray(new Uint16Array(g.index!.array)),
		);
		g.dispose();
		return doc.createMesh(name).addPrimitive(primitive);
	};
	const chassis = mesh(
		"body",
		new BoxGeometry(0.2, 0.03, 0.104),
		[0.08, 0.32, 0.42],
	);
	const wheel = mesh(
		"tyre",
		new CylinderGeometry(radius, radius, 0.02, 24).rotateX(Math.PI / 2),
		[0.035, 0.045, 0.055],
	);
	const mark = mesh(
		"spoke",
		new BoxGeometry(0.022, 0.005, 0.021).translate(0.011, 0, 0),
		[0.78, 0.68, 0.44],
	);
	const pan = mesh(
		"mount",
		new BoxGeometry(0.05, 0.03, 0.05),
		[0.78, 0.38, 0.12],
	);
	const lens = mesh(
		"lens",
		new CylinderGeometry(0.009, 0.009, 0.001, 16)
			.rotateZ(Math.PI / 2)
			.translate(0.0255, 0, 0),
		[0.025, 0.038, 0.05],
	);
	const stand = mesh(
		"stand",
		new CylinderGeometry(0.012, 0.012, 0.02, 16).translate(0, 0.025, 0),
		[0.15, 0.18, 0.2],
	);
	const axle = mesh(
		"axle",
		new CylinderGeometry(0.005, 0.005, 0.14, 12).rotateX(Math.PI / 2),
		[0.15, 0.18, 0.2],
	);
	for (const [i, id] of [...bodies, "onboard"].entries()) {
		const node = doc.createNode(id);
		scene.addChild(node);
		if (id === "onboard") {
			node.setCamera(
				doc
					.createCamera(id)
					.setType("perspective")
					.setYFov(Math.PI / 3)
					.setZNear(0.002)
					.setZFar(100),
			);
		} else if (id === "pan") {
			node.setMesh(pan).addChild(doc.createNode().setMesh(lens));
		} else if (id === "chassis") {
			node.setMesh(chassis).addChild(doc.createNode().setMesh(stand));
			for (const x of [-wheelbase / 2, wheelbase / 2])
				node.addChild(doc.createNode().setMesh(axle).setTranslation([x, 0, 0]));
		} else {
			node.setMesh(wheel).addChild(doc.createNode().setMesh(mark));
		}
		const initial = run.frames[0]!.poses[i]!;
		node
			.setTranslation([initial[0]!, initial[1]!, initial[2]!])
			.setRotation([initial[3]!, initial[4]!, initial[5]!, initial[6]!]);
		for (const path of ["translation", "rotation"] as const) {
			const xyz = path === "translation";
			const data = run.frames.flatMap((f) =>
				xyz ? f.poses[i]!.slice(0, 3) : f.poses[i]!.slice(3),
			);
			const values = doc
				.createAccessor()
				.setType(xyz ? "VEC3" : "VEC4")
				.setArray(new Float32Array(data))
				.setBuffer(buffer);
			const sampler = doc
				.createAnimationSampler()
				.setInput(times)
				.setOutput(values)
				.setInterpolation("LINEAR");
			anim
				.addSampler(sampler)
				.addChannel(
					doc
						.createAnimationChannel()
						.setSampler(sampler)
						.setTargetNode(node)
						.setTargetPath(path),
				);
		}
	}
	return new NodeIO().writeBinary(doc);
}
