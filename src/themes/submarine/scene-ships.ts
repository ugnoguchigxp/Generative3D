import {
	DoubleSide,
	Group,
	Mesh,
	ShaderMaterial,
	Vector3,
	type Scene,
} from "three";
import { shaped, type Piece } from "../../algorithms/boat/shaped";
import { made, mounted } from "../../parts/ship/three";
import type { Dive } from "./dive";
import { planOf } from "./fleet";
import type { Part } from "./parts";
import type { Lit } from "./scene-layers";
import { depthOnly, partShaders } from "./shaders/parts";
import type { Build } from "./sights";
import { passingAt } from "./transit";

/** Share the hull and fitting buffers with their depth pass. Only the current dive is held. */
export function createFleet(scene: Scene, casters: Scene, shared: Lit) {
	const shadow = new ShaderMaterial({
		side: DoubleSide,
		vertexShader:
			"void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
		fragmentShader: depthOnly,
	});
	function ship(pieces: Piece[], part?: Part) {
		const material = new ShaderMaterial({
			side: DoubleSide,
			defines: { SUBMERGED_HULL: 1 },
			vertexColors: true,
			vertexShader: partShaders.vertex,
			fragmentShader: partShaders.fragment,
			uniforms: {
				...shared,
				uGlass: { value: 0 },
				uHull: { value: new Vector3(part?.wear, part?.crust, part?.skin) },
			},
		});
		const body = made(pieces, material, 0);
		const gear = mounted(
			scene,
			material,
			part?.vessel?.section.fittings ?? [],
			0,
		);
		const root = new Group(),
			shade = new Group();
		// Opaque, below the waterline. Draw first so the floor behind it is hidden early.
		root.renderOrder = -1;
		scene.add(root);
		casters.add(shade);
		if (part?.vessel)
			part.vessel.world.decompose(root.position, root.quaternion, root.scale);
		for (const mesh of [...body.meshes, ...gear.meshes]) {
			root.add(mesh);
			const cast = new Mesh(mesh.geometry, shadow);
			cast.matrixAutoUpdate = false;
			cast.matrix = mesh.matrixWorld;
			shade.add(cast);
		}
		root.updateMatrixWorld(true);
		return {
			show(on: boolean) {
				root.visible = shade.visible = on;
			},
			move({ x, y, z, yaw, angle }: ReturnType<typeof passingAt>) {
				root.position.set(x, y, z);
				root.rotation.y = yaw;
				body.rotate(angle);
				root.updateMatrixWorld(true);
			},
			dispose() {
				root.removeFromParent();
				shade.removeFromParent();
				gear.dispose();
				body.dispose();
				material.dispose();
			},
		};
	}
	type Model = ReturnType<typeof ship>;
	let current: Dive | undefined;
	let wreck: Model[] = [];
	let passing: Model | undefined;
	function release() {
		for (const section of wreck) section.dispose();
		wreck = [];
		passing?.dispose();
		passing = undefined;
		current = undefined;
	}
	return {
		show(dive: Dive, build: Build, near: boolean, time: number) {
			if (current !== dive) {
				release();
				current = dive;
				if (dive.sight.vessel)
					for (const part of build.parts)
						if (part.vessel) wreck.push(ship(part.vessel.section.pieces, part));
			}
			for (const section of wreck) section.show(near);
			const pass = dive.transit;
			if (pass && time >= pass.start && time <= pass.end) {
				passing ??= ship(shaped(planOf(pass.kind, dive.seed)));
				passing.move(passingAt(pass, time));
			} else if (passing) {
				passing.dispose();
				passing = undefined;
			}
		},
		dispose() {
			release();
			shadow.dispose();
		},
	};
}
