import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	Float32BufferAttribute,
	Group,
	HemisphereLight,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
	type BufferGeometry,
	type CanvasTexture,
	type Texture,
} from "three";
import type { Item, Street } from "../../algorithms/edo";
import { seals } from "../../algorithms/edo/build";
import { across, ground, shapeOfLot } from "../../algorithms/edo/shape";
import { point, type Built } from "../../algorithms/house/pieces";
import { builtGeometry } from "../../parts/grounds/shape";
import { distances, readProp, type PropShapes } from "../../parts/models/read";
import {
	finish,
	lanternPaper,
	shopSigns,
	skyFragment,
	sunDirection,
} from "./finish";

type Name = Item["name"];
type Models = PropShapes<Name>;
type Files = Record<Name, ArrayBuffer>;
/** Load once for all the streets. The caller owns the geometries. */
export async function edoModels(files: Files) {
	const shapes = {} as Models;
	for (const name of Object.keys(files) as Name[]) {
		const made = await readProp(name, files[name]);
		for (const g of Object.values(made)) {
			const tint = g.getAttribute("aPaint"),
				look = g.getAttribute("aLook");
			const data = new Float32Array(tint.count * 3);
			for (let i = 0; i < tint.count; i++) {
				const colour = new Color(
					tint.getX(i),
					tint.getY(i),
					tint.getZ(i),
				).convertSRGBToLinear();
				colour.multiplyScalar(0.42 + 0.58 * look.getY(i)).toArray(data, i * 3);
			}
			g.setAttribute("color", new Float32BufferAttribute(data, 3));
		}
		shapes[name] = made;
	}
	return shapes;
}

function goods(plan: Street, models: Models, sheet: CanvasTexture) {
	const group = new Group();
	const mat = new MeshLambertMaterial({ vertexColors: true });
	const lantern = lanternPaper(sheet);
	const positions = plan.lots.flatMap((lot) =>
		lot.props.map(({ name, at }) => {
			const pos = new Vector3(...point(lot.f, at));
			const colour = new Color();
			if (name === "edo-lantern") {
				const shop = lot.shops.find((s) => Math.abs(at[0] - s.x) < s.wide / 2)!;
				colour.r = seals.indexOf(shop.mark);
			} else if (name === "edo-silk") {
				const tint = 0.85 + 0.19 * Math.sin(at[0] * 41 + at[1] * 5);
				colour.setRGB(tint, 0.907, 1.79 - tint);
			} else if (name === "edo-paper") {
				colour.multiplyScalar(0.818 + 0.165 * Math.cos(at[0] * 5));
			}
			return {
				name,
				pos,
				colour,
				matrix: new Matrix4()
					.makeRotationY(lot.face === 1 ? 0 : Math.PI)
					.setPosition(pos),
			};
		}),
	);
	const batches = [...new Set(positions.map((p) => p.name))].map((name) => {
		const items = positions.filter((p) => p.name === name);
		const meshes = distances.map((d) => {
			const mesh = new InstancedMesh(
				models[name][d],
				name === "edo-lantern" ? lantern : mat,
				items.length,
			);
			// The walk precompiles every distance, including batches with no visible lanterns yet.
			if (name === "edo-lantern") mesh.setColorAt(0, items[0]!.colour);
			mesh.castShadow = mesh.receiveShadow = true;
			group.add(mesh);
			return mesh;
		});
		let last = "";
		return {
			update(eye: Vector3) {
				const key = items
					.map(({ pos }) => {
						const d = pos.distanceToSquared(eye);
						return d < 6 * 6 ? 0 : d < 17 * 17 ? 1 : 2;
					})
					.join("");
				if (key === last) return;
				last = key;
				for (const mesh of meshes) mesh.count = 0;
				items.forEach((item, i) => {
					const m = meshes[Number(key[i])]!;
					m.setColorAt(m.count, item.colour);
					m.setMatrixAt(m.count++, item.matrix);
				});
				for (const m of meshes) {
					m.visible = m.count > 0;
					m.instanceMatrix.needsUpdate = true;
					if (m.instanceColor) m.instanceColor.needsUpdate = true;
					if (m.visible) m.computeBoundingSphere();
				}
			},
			dispose() {
				for (const mesh of meshes) mesh.dispose();
			},
		};
	});
	return {
		group,
		update(eye: Vector3) {
			for (const batch of batches) batch.update(eye);
		},
		dispose() {
			mat.dispose();
			lantern.dispose();
			for (const batch of batches) batch.dispose();
		},
	};
}

/** The same afternoon sky for the model and the view from the street. */
export function edoSky(horizon: number) {
	const sky = new Mesh(
		new SphereGeometry(horizon, 24, 12),
		new ShaderMaterial({
			side: BackSide,
			depthWrite: false,
			vertexShader:
				"varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: skyFragment,
		}),
	);
	sky.frustumCulled = false;
	return sky;
}

/** A section of the street. While walking, share the signs and prepare one side of a lot per frame. */
export function edoRow(
	plan: Street,
	models: Models,
	tex: CanvasTexture,
	reflection: { value: Texture | null } | undefined,
	openEnd: boolean | "both",
	stream?: { flip: number },
) {
	const buildings = new Group();
	const { road, long, deep, opposite } = plan.values;
	const lights = { value: 1 };
	const surface = finish(tex, road, lights, reflection, stream?.flip);
	const shapes: BufferGeometry[] = [];
	function add(shape: Built, cast = true, lanterns: Vector3[] = []) {
		const geo = builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
		// Static falloff calculated per vertex, so dozens of hanging lamps
		// share a single draw and do not require dozens of active point lights.
		const at = new Vector3(),
			positions = geo.getAttribute("position");
		const amount = new Float32Array(positions.count);
		for (const lamp of lanterns) {
			for (let k = 0; k < positions.count; k++) {
				const d = at.fromBufferAttribute(positions, k).distanceToSquared(lamp);
				if (d < 3.24)
					amount[k] = Math.max(amount[k]!, (1 - d / 3.24) / (1 + 3.3 * d));
			}
		}
		geo.setAttribute("aWarm", new Float32BufferAttribute(amount, 1));
		const mesh = new Mesh(geo, surface);
		mesh.castShadow = cast;
		mesh.receiveShadow = true;
		buildings.add(mesh);
		shapes.push(geo);
	}

	// ground() normally extends ten centimetres beyond a closed street at either end.
	add(ground(stream ? long - 0.2 : long, road, deep, opposite), false);
	if (openEnd !== "both") add(across(long, road, openEnd));
	function* lots() {
		for (const lot of plan.lots) {
			const lamps = lot.props
				.filter((p) => p.name === "edo-lantern")
				.map((p) => {
					const light = new Vector3(...point(lot.f, p.at));
					light.y += 0.285;
					return light;
				});
			add(shapeOfLot(lot, false), true, lamps);

			yield;
			add(shapeOfLot(lot, true));
			yield;
		}
	}
	const pending = lots();
	const props = goods(plan, models, tex);
	buildings.add(props.group);
	return {
		buildings,
		prepare() {
			return pending.next().done === true;
		},
		update(eye: Vector3, show = true) {
			lights.value = show ? 1 : 0;
			props.group.visible = show;
			if (show) props.update(eye);
		},
		dispose() {
			buildings.removeFromParent();
			for (const g of shapes) g.dispose();
			props.dispose();
			surface.dispose();
		},
	};
}

export function edoLight(
	horizon: number,
	reach: number,
	haze = 0.009 * (143 / horizon),
) {
	const scene = new Scene();
	scene.background = new Color(0x33393a);
	const fog = new FogExp2(0xc9bfb0, haze);
	scene.fog = fog;
	const sun = new DirectionalLight(0xffdb9e, 5.95);
	sun.position.copy(sunDirection);
	sun.castShadow = true;
	sun.position.multiplyScalar(1.45);
	const camera = sun.shadow.camera;
	Object.assign(camera, {
		left: -reach,
		right: reach,
		bottom: -reach,
		top: reach,
		near: 0.1,
		far: 180,
	});
	camera.updateProjectionMatrix();
	sun.shadow.mapSize.set(4096, 4096);
	sun.shadow.normalBias = 0.021;
	sun.shadow.bias = -0.00013;
	sun.shadow.radius = 1.4;
	scene.add(sun, new HemisphereLight(0xc0d9ff, 0xffd6af, 1.4));
	const sky = edoSky(horizon);
	scene.add(sky);

	return {
		scene,
		update(eye: Vector3) {
			sky.visible = eye.y < 12;
			fog.density = sky.visible ? haze : 0;
			sky.position.copy(eye);
		},
		dispose() {
			sky.material.dispose();
			sky.geometry.dispose();
			sun.shadow.dispose();
		},
	};
}

/** A scene at metre scale. Views and paths belong to its caller. */
export function makeEdoScene(
	plan: Street,
	models: Models,
	reflection?: { value: Texture | null },
	horizon = 143,
	openEnd: boolean | "both" = false,
) {
	const { road, long, deep, opposite } = plan.values;
	const tex = shopSigns();
	const light = edoLight(
		horizon,
		Math.hypot(long / 2, Math.max(deep, opposite) + road / 2) + 1,
	);
	const row = edoRow(plan, models, tex, reflection, openEnd);
	while (!row.prepare()) {
		/* Build the whole street for a fixed scene. */
	}
	light.scene.add(row.buildings);
	return {
		scene: light.scene,
		buildings: row.buildings,
		update(eye: Vector3, show = true) {
			light.update(eye);
			row.update(eye, show);
		},
		dispose() {
			row.dispose();
			light.dispose();
			tex.dispose();
		},
	};
}
