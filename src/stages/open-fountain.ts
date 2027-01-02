/** One set of stonework and three transparent passes, shared by the park and the studies. */
import {
	BufferGeometry,
	DoubleSide,
	Frustum,
	Matrix4,
	Mesh,
	ShaderMaterial,
	type Object3D,
	type Scene,
	type WebGLRenderer,
	type PerspectiveCamera,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Fountain } from "../algorithms/fountain";
import { append } from "../algorithms/fountain/stone";
import { built } from "../algorithms/house/pieces";
import type { V } from "../algorithms/vector";
import { builtGeometry, type Placed } from "../parts/grounds/shape";
import { builtVertex } from "../parts/grounds/built";
import { sculptures } from "../parts/fountains/sculptures";
import {
	stone,
	surfaceVertex,
	pond,
	flowVertex,
	stream,
	splashVertex,
	splash,
} from "../parts/fountains/glsl";
import { lighting, type Shared } from "./open-light";
import { createMirror } from "./mirror";
import { levels, running, spray } from "./fountain-water";

async function masonry(plan: Fountain) {
	const all: Placed[] = [{ shape: plan.body, x: 0, y: 0, z: 0, turn: 0 }];
	const models = new Set(plan.figures.map((f) => f.name));
	for (const name of models) {
		const response = await fetch(sculptures[name]);
		if (!response.ok) throw new Error("Could not load " + name);
		const asset = await new GLTFLoader().parseAsync(
			await response.arrayBuffer(),
			"",
		);
		const mesh = asset.scene.children[0];
		if (!(mesh instanceof Mesh)) throw new Error("Missing sculpture " + name);
		const g: BufferGeometry = mesh.geometry;
		// glTF may interleave positions and normals in one buffer view.
		function unpack(name: string) {
			const a = g.getAttribute(name);
			const result: number[] = [];
			for (let i = 0; i < a.count; i++)
				result.push(a.getX(i), a.getY(i), a.getZ(i));
			return result;
		}
		const sculpt = {
			position: unpack("position"),
			normal: unpack("normal"),
			index: g.getIndex()!.array,
		};
		for (const it of plan.figures) {
			if (it.name !== name) continue;
			const shape = built();
			append(
				shape,
				[0, 0, 0],
				sculpt,
				{ stuff: it.colour[0] > 0.6 ? "concrete" : "iron", tint: it.colour },
				it.size,
			);
			// Trevi's marble carries the ambient occlusion of the carved recesses.
			const colours = g.getAttribute("color");
			if (colours)
				for (let i = 0; i < colours.count; i++) {
					shape.tint[3 * i]! *= colours.getX(i);
					shape.tint[3 * i + 1]! *= colours.getY(i);
					shape.tint[3 * i + 2]! *= colours.getZ(i);
				}
			const [x, y, z] = it.foot;
			all.push({ shape, x, y, z, turn: it.turn });
		}
		g.dispose();
		mesh.material.dispose();
	}
	return builtGeometry(all);
}
export function createFountain(
	scene: Scene,
	shared: Shared,
	plan: Fountain,
	at: V = [0, 0, 0],
	hostLake = false,
) {
	const basin = plan.pools[0]!,
		level = at[1] + basin.at[1];
	const mirror = createMirror(scene, { soft: true });
	const uniforms = {
		...shared,
		uReflection: { value: mirror.texture },
		uReflectView: { value: mirror.seen },
		uReflecting: { value: 0 },
		uLevel: { value: level },
		uLake: { value: basin.lake ? 1 : 0 },
		uStop: { value: 1e9 },
		uRhythm: { value: { steady: 0, wave: 1, pulse: 2 }[plan.values.rhythm] },
	};
	const meshes: Mesh<BufferGeometry, ShaderMaterial>[] = [];
	function add(
		g: BufferGeometry,
		vertexShader: string,
		fragment: string,
		order: number,
	) {
		const material = new ShaderMaterial({
			vertexShader,
			fragmentShader: lighting + "\n" + fragment,
			uniforms,
			side: DoubleSide,
			transparent: order > 0,
			depthWrite: order === 0 || order === 1,
		});
		const mesh = new Mesh(g, material);
		mesh.position.set(...at);
		mesh.renderOrder = order;
		meshes.push(mesh);
		scene.add(mesh);
		return mesh;
	}
	const body = add(new BufferGeometry(), builtVertex, stone, 0);
	const surface =
		basin.floor || (basin.lake && hostLake)
			? undefined
			: add(levels(plan), surfaceVertex, pond, 1);
	if (plan.streams.length) {
		add(running(plan), flowVertex, stream, 2);
		add(spray(plan), splashVertex, splash, 3);
	}
	let gone = false;
	const frame = new Frustum(),
		projection = new Matrix4();
	let loading: Promise<void> | undefined;
	return {
		body,
		surface,
		ready() {
			return (loading ??= masonry(plan).then((g) => {
				if (!gone) body.geometry.copy(g);
				g.dispose();
			}));
		},
		show(visible: boolean) {
			for (const m of meshes) m.visible = visible;
			// Shadow casters mirror the position of their source mesh.
			body.position.y = visible ? at[1] : -5000;
		},
		stopAt(second: number) {
			uniforms.uStop.value = second;
		},
		reflect(
			renderer: WebGLRenderer,
			camera: PerspectiveCamera,
			hidden: Object3D[] = [],
		) {
			uniforms.uReflecting.value = 0;
			if (
				!surface ||
				!surface.visible ||
				camera.position.y <= level ||
				camera.position.distanceTo(surface.position) > plan.values.width * 6
			)
				return;
			frame.setFromProjectionMatrix(
				projection.multiplyMatrices(
					camera.projectionMatrix,
					camera.matrixWorldInverse,
				),
			);
			surface.updateMatrixWorld();
			if (!frame.intersectsObject(surface)) return;
			mirror.draw(renderer, camera, { level, coarser: 3 }, [
				surface,
				...hidden,
			]);
			uniforms.uReflecting.value = 1;
		},
		dispose() {
			gone = true;
			mirror.dispose();
			for (const m of meshes) {
				m.removeFromParent();
				m.geometry.dispose();
				m.material.dispose();
			}
		},
	};
}
