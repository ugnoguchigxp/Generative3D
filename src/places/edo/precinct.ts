import {
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	MeshStandardMaterial,
	Vector3,
	type Scene,
	type BufferGeometry,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
	frame,
	joined,
	toned,
	type Built,
	type Rgb,
} from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import {
	gardenParts,
	householdParts,
	type GardenPart,
	type Site,
} from "../../algorithms/japanese-house/plan";
import { shrubShape } from "../../algorithms/japanese-house/planting";
import { common, landLight } from "../../parts/climate/glsl";
import { modelGlsl } from "../../parts/garden/model-glsl";
import {
	cutStones,
	foundStones,
	paved,
	type Spot,
} from "../../parts/garden/paving";
import { builtGeometry } from "../../parts/grounds/shape";
import { readProp } from "../../parts/models/read";
import { gilding } from "./gilding";
import { edoModels } from "./scene";

export type HouseFile = (typeof householdParts)[number] | GardenPart | "amida";
type Garden = Record<GardenPart, BufferGeometry>;

// The viewer keeps the models across changes of house. The statue has its own materials.
export async function houseModels(files: Record<HouseFile, ArrayBuffer>) {
	const household = Object.fromEntries(
		householdParts.map((key) => [key, files[key]]),
	) as Parameters<typeof edoModels>[0];
	const garden = {} as Garden;
	const [models, { scene: statue }] = await Promise.all([
		edoModels(household),
		new GLTFLoader()
			.setMeshoptDecoder(MeshoptDecoder)
			.parseAsync(files.amida, ""),
		Promise.all(
			gardenParts.map(async (key) => {
				const { near } = await readProp(key, files[key]);
				garden[key] = near;
			}),
		),
	]);
	statue.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		o.castShadow = o.receiveShadow = true;
		if (o.material instanceof MeshStandardMaterial) gilding(o.material);
	});
	return { models, statue, garden };
}

// Keep the joints below the top of the flagstones. The shoulders are set in smaller fieldstones.
export function approach(
	out: Built,
	{ x, start, end, half }: NonNullable<Site["path"]>,
	seed: number,
	temple: boolean,
) {
	const long = end - start;
	const lay = (stones: Spot[][], offset: number, tint: Rgb, at: number) => {
		const { look, ...mesh } = paved(
			stones,
			(along, aside, up) => [x + offset + aside, 0.017 + up, end - along],
			{ seed: at, round: 0.014 },
		);
		const shape: Built = { ...mesh, tint: [], look: [] };
		for (let i = 0; i < look.length; i += 4) {
			shape.tint.push(...toned(tint, look[i + 1]!));
			shape.look.push(
				stuffs.indexOf("ashlar"),
				234,
				Math.round(255 * look[i + 3]!),
			);
		}
		joined(out, frame([0, 0, 0]), shape);
	};
	const curb = 0.126;
	lay(cutStones(long, half - curb, seed, 0.385), 0, [0.565, 0.56, 0.534], seed);
	for (const s of [-1, 1]) {
		lay(
			cutStones(long, curb / 2, seed + s, 0.24),
			s * (half - curb / 2),
			[0.452, 0.449, 0.436],
			seed + s,
		);
		if (temple)
			lay(
				foundStones(long, 0.244, seed + 2 * s),
				s * (half + 0.252),
				[0.445, 0.433, 0.391],
				seed + 2 * s,
			);
	}
}

function gardenFinish(evening: { value: number }) {
	const mat = new MeshLambertMaterial();
	mat.onBeforeCompile = (s) => {
		s.uniforms.evening = evening;
		const shared = "varying vec3 vWorld,vOwn; varying vec4 vLook,vPaint;\n";
		s.vertexShader =
			shared +
			"attribute vec4 aLook,aPaint;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
 #include <begin_vertex>
 vWorld=(modelMatrix*vec4(position,1.)).xyz; vOwn=position;
 vLook=aLook; vPaint=aPaint;
 `,
			);
		s.fragmentShader =
			shared +
			"uniform float evening,uShadowStrength;\n" +
			common +
			landLight +
			modelGlsl +
			s.fragmentShader
				.replace(
					"#include <normal_fragment_maps>",
					`
 vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
 vec3 dx=dFdx(vWorld),dy=dFdy(vWorld);
 float pixel=max(1.e-6,max(length(dx),length(dy)));
 Made made=madeOf(int(vLook.x+.01),fract(vLook.x+.01),vPaint,vOwn,n,normalize(cross(dx,dy)),vec2(0.,-1.),vLook.y,pixel);
 normal=normalize(mat3(viewMatrix)*made.normal);
 vec3 stone=made.colour;
 float film=rockNoise(vWorld*6.).x+.34*rockNoise(vWorld*39.).x;
 float moss=made.moss*smoothstep(.11,.62,film+.41*made.normal.y-.77*smoothstep(.04,.44,vOwn.y));
 stone=mix(stone,vec3(.302,.369,.222),moss);
 diffuseColor.rgb=pow(max(vec3(.001),stone),vec3(2.18))*mix(.32,1.04,made.open);
 `,
				)
				.replace(
					"#include <opaque_fragment>",
					`
 outgoingLight+=vec3(1.,.45,.11)*made.glow*(.067+evening*1.11);
 #include <opaque_fragment>
 `,
				);
	};
	return mat;
}

export function placeGarden(
	scene: Scene,
	site: Site,
	models: Garden,
	mat: MeshLambertMaterial,
	evening: { value: number },
) {
	const stone = gardenFinish(evening);
	for (const { name, at, turn = 0, scale = 1 } of site.ornaments) {
		const mesh = new Mesh(models[name], stone);
		mesh.position.set(...at);
		mesh.scale.setScalar(scale);
		mesh.rotation.y = turn;
		mesh.castShadow = mesh.receiveShadow = true;
		scene.add(mesh);
	}
	const shrubs: InstancedMesh[] = [];
	for (const variety of new Set(site.bushes.map((b) => b.variety))) {
		const group = site.bushes.filter((b) => b.variety === variety);
		const g = builtGeometry([
			{ x: 0, y: 0, z: 0, turn: 0, shape: shrubShape(variety) },
		]);
		const mesh = new InstancedMesh(g, mat, group.length);
		group.forEach(({ at, turn, size }, i) =>
			mesh.setMatrixAt(
				i,
				new Matrix4()
					.makeRotationY(turn)
					.scale(new Vector3(...size))
					.setPosition(...at),
			),
		);
		mesh.castShadow = mesh.receiveShadow = true;
		scene.add(mesh);
		shrubs.push(mesh);
	}
	return () => {
		for (const mesh of shrubs) {
			mesh.geometry.dispose();
			mesh.dispose();
		}
		stone.dispose();
	};
}
