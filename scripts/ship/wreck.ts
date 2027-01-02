import {
	Box3,
	Vector3,
	Color,
	DirectionalLight,
	DoubleSide,
	Fog,
	Group,
	HemisphereLight,
	Mesh,
	MeshStandardMaterial,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	type WebGLRenderer,
} from "three";
import { wearGlsl } from "../../src/parts/ship/wear";
import { noiseGlsl } from "../../src/parts/value-noise";
import { made, mounted } from "../../src/parts/ship/three";
import type { Damage } from "../../src/algorithms/boat/wreck";
import { wrecked } from "../../src/algorithms/boat/shaped";
import { type VesselPlan } from "../../src/algorithms/boat/submarine";
import type { StageDrawn } from "../../src/player/drawn";

/** The wreck and its fittings use the very same positions as the portable GLB. No extra stage or scene assets. */
export function wreck(
	renderer: WebGLRenderer,
	plan: VesselPlan,
	damage?: Damage,
): Pick<StageDrawn, "draw" | "prepare" | "resize" | "dispose"> {
	const { long, wide } = plan.asked;
	const scene = new Scene(),
		camera = new PerspectiveCamera(35, 16 / 9, 0.12, long * 6);
	const blue = new Color(0x103a4a);
	scene.background = blue;
	const sunken = wrecked(plan, damage);
	const across = sunken.record.pose === "broken" ? wide * 1.26 : wide * 0.73;
	const distance = Math.max(long * 1.19, long + across);
	const haze = distance - long;
	scene.fog = new Fog(blue, long * 0.79 + haze, long * 1.94 + haze);
	const light = new DirectionalLight(0xc0f7ff, 2.6);
	light.position.set(0.58, 1, -0.26);
	light.castShadow = true;
	light.shadow.mapSize.set(2048, 2048);
	const edge = long * 0.79;
	Object.assign(light.shadow.camera, {
		left: -edge,
		right: edge,
		top: edge,
		bottom: -edge,
		far: long * 4,
	});
	light.position.setLength(long * 2);
	light.shadow.normalBias = long * 0.00045;
	light.shadow.bias = -0.00016;
	const sand = new Mesh(
		new PlaneGeometry(long * 8, long * 8),
		new MeshStandardMaterial({ color: 0x70847d }),
	);
	sand.rotation.x = -Math.PI / 2;
	sand.receiveShadow = true;
	scene.add(sand, light, new HemisphereLight(0x83dfea, 0x4b6056, 1.14));
	const material = new MeshStandardMaterial({
		vertexColors: true,
		side: DoubleSide,
		roughness: 0.85,
	});
	// Use the same weathering as a wreck lit by the submersible. Keep the portable model texture-free.
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uWood = { value: sunken.record.hull.material === "wood" };
		const coords = `varying vec3 vWorld;
        varying vec3 vLocal;
        `;
		shader.vertexShader =
			coords +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        vLocal=vec3(position.z,position.y,-position.x);`,
			);
		shader.fragmentShader =
			coords +
			`
        uniform bool uWood;
        const float vThin=0.;
        #define uEye cameraPosition
        vec3 fromScreen(vec3 colour){return pow(max(colour,vec3(0.)),vec3(2.2));}
        ${noiseGlsl}
        ${wearGlsl}
        ` +
			shader.fragmentShader.replace(
				"#include <normal_fragment_maps>",
				`#include <normal_fragment_maps>
        vec3 worldNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
        vec3 paint=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1./2.2));
        vec3 aged=uWood?rotted(paint,worldNormal,.82):rusted(paint,worldNormal,.84);
        diffuseColor.rgb=fromScreen(mix(paint,aged,uWood ? .71 : .64));
        // Soft light from the viewer catches the equipment on the shaded side.
        float facing=max(0.,dot(worldNormal,normalize(cameraPosition-vWorld)));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.42,.66,.61)*(.24+.76*facing);
        normal=normalize(mat3(viewMatrix)*worldNormal);`,
			);
	};
	const target = new Vector3();
	const sections = sunken.sections.map((half) => {
		const hull = made(half.pieces, material, 0),
			gear = mounted(renderer, material, half.fittings, 0);
		const group = new Group();
		group.position.set(...half.at);
		group.rotation.z = half.roll;
		for (const mesh of [...hull.meshes, ...gear.meshes]) {
			mesh.castShadow = mesh.receiveShadow = true;
			group.add(mesh);
		}
		scene.add(group);
		return { hull, gear, group };
	});
	return {
		async prepare() {
			const bounds = new Box3();
			for (const { group } of sections) bounds.expandByObject(group, true);
			bounds.getCenter(target);
			target.y *= 0.76;
		},
		resize(w, h, pixels) {
			renderer.setPixelRatio(pixels);
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
		},
		draw(_, second) {
			const a = 0.53 + 0.22 * Math.sin((second - 4) * 0.29);
			camera.position.set(
				distance * Math.cos(a),
				distance * 0.47,
				distance * Math.sin(a),
			);
			camera.position.add(target);
			camera.lookAt(target);
			// Other stages manage their own shadows. This static scene needs one depth pass before sampling it.
			const { enabled, needsUpdate } = renderer.shadowMap;
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.needsUpdate = !light.shadow.map;
			try {
				renderer.render(scene, camera);
			} finally {
				renderer.shadowMap.enabled = enabled;
				renderer.shadowMap.needsUpdate = needsUpdate;
			}
		},
		dispose() {
			for (const { hull, gear } of sections) {
				hull.dispose();
				gear.dispose();
			}
			light.shadow.dispose();
			sand.geometry.dispose();
			sand.material.dispose();
			material.dispose();
		},
	};
}
