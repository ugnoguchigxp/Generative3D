import {
	AddEquation,
	BufferAttribute,
	BufferGeometry,
	CustomBlending,
	DataTexture,
	DoubleSide,
	type IUniform,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	OneFactor,
	PlaneGeometry,
	RepeatWrapping,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
} from "three";
import {
	type Picture,
	type Mesh as Shape,
	tornPicture,
	veilPicture,
	type Water,
	type Waterfall,
} from "../../algorithms/waterfall";
import { type Parted, weatheringGlsl, type Weathering } from "../crags/glsl";
import { createSceneCrags } from "../crags/three";
import type { RockName } from "../rocks/kinds";
import { createSceneRocks } from "../rocks/three";
import { overMetal } from "../vision/metal-three";
import {
	bowFragment,
	bowVertex,
	fallFragment,
	fallVertex,
	poolFragment,
	poolVertex,
	ROUND,
} from "./glsl";
import { sprayMesh } from "./spray";

const names = { water: "aWater", state: "aState", side: "aSide" } as const;
function geometryOf({ position, normal, index, extra }: Shape) {
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(position, 3));
	geometry.setAttribute("normal", new BufferAttribute(normal, 3));
	for (const [name, as] of Object.entries(names)) {
		const own = extra[name];
		if (own) geometry.setAttribute(as, new BufferAttribute(own.data, own.size));
	}
	geometry.setIndex(new BufferAttribute(index, 1));
	geometry.computeBoundingSphere();
	return geometry;
}
function textureOf({ size, data }: Picture) {
	const texture = new DataTexture(data, size, size);
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.anisotropy = 8;
	texture.needsUpdate = true;
	return texture;
}
/** What all waterfalls are painted with: they take a third of a second to make, so those who draw several make them once. */
export function createFallPictures() {
	const torn = textureOf(tornPicture(512, 7));
	const veil = textureOf(veilPicture(256, 7));
	return {
		torn,
		veil,
		dispose() {
			torn.dispose();
			veil.dispose();
		},
	};
}
/** As ../crags/three.ts wants it. */
function cragOf({ position, normal, index, extra }: Shape) {
	const { shade, seed, open } = extra;
	const rock = new Float32Array((position.length / 3) * 4);
	for (let i = 0; i < rock.length / 4; i++)
		rock.set(
			[
				position[i * 3 + 1]!,
				shade?.data[i] ?? 1,
				seed?.data[i] ?? 1,
				open?.data[i] ?? 1,
			],
			i * 4,
		);
	return { position, normal, rock, index };
}

/** How wet the rock is, by how far it is from where the water comes down, and how much of the sky it sees. */
const rockyGlsl = (feet: number) => /* glsl */ `
uniform vec2 uBase;
uniform float uWets;
uniform vec4 uFoot[${feet}];
uniform vec2 uAt;
uniform float uShut;
uniform float uHigh;
uniform float uUp;
float wetBy(vec3 at) {
	float off = 1e6;
	for (int k = 0; k < ${feet}; k++) off = min(off, length(at.xz - uAt - uFoot[k].xz) - uFoot[k].w);
	vec2 p = at.xz - uAt;
	return 1.0 - smoothstep(0.0, uWets, off + uWets * 0.6 * (noise2(p / uWets * 3.0 + at.y / uWets * 2.0) - 0.5));
}
/** Down between the sides of a valley there is less of the sky. */
float skyOver(vec3 at) { return mix(1.0, mix(0.55, 1.0, smoothstep(-0.5, 0.95, (at.y - uUp) / uHigh)), min(1.0, uShut * 1.4)); }
`;
/** Along the foot the rock asks at so many places how far the water is. */
const FEET = 24;

/** The order in which what one sees through is drawn, after all else that lies as far off: the water behind, that before it, spray (./spray.ts) and the bow. */
const ORDER = {
	pool: 2,
	behind: 3,
	springs: 4,
	sheet: 5,
	spray: 25,
	bow: 27,
} as const;

/**
 * A waterfall (../../algorithms/waterfall) for a three.js scene. `uniforms` and `light`: as ../streams has them, and `uBase`.
 * `up`: how high its pool stands in the scene. Its meshes may be moved along x and z.
 */
export function createSceneWaterfall(
	falls: Water & Partial<Pick<Waterfall, "cliff" | "fallen">>,
	options: {
		uniforms: Record<string, IUniform>;
		light: string;
		/** The rock that it comes down, if any is to be drawn. */
		rock?: { kind: RockName; weathering: Weathering; parted?: Parted };
		up: number;
		high: number;
		/** Metres from its foot to where its pool ends in a stream, if it does. */
		ends?: number;
		/** There is water there already: of its pool nothing is drawn but the foam. */
		foam?: boolean;
		/** The colour of deep water, and of water that light comes through; and how high the land stands all round it, as the sine of that angle. */
		deep?: readonly [number, number, number];
		thin?: readonly [number, number, number];
		shut?: number;
		/** Where the light is told as eyes see it that have got used to the shade: `uUsed` in ./glsl.ts. */
		used?: readonly [most: number, white: number];
		/** The shape of its rock, as ../crags has it, if it has none of its own; its places as high as in the scene. */
		face?: Parameters<ReturnType<typeof createSceneCrags>["build"]>[0];
		/** Its pictures, if they are shared with others; and what else is drawn before it. */
		pictures?: Omit<ReturnType<typeof createFallPictures>, "dispose">;
		after?: number;
	},
) {
	const { uniforms: shared, light, rock, up, high } = options;
	const { deep = [0.1, 0.27, 0.235], thin = [0.42, 0.58, 0.53] } = options;
	const { shut = 0, ends = 0, foam } = options;
	const { face, after = 0, used = [0, 0] } = options;
	const painted = options.pictures ? undefined : createFallPictures();
	const { torn, veil } = options.pictures ?? painted!;
	const large = Math.min(1.15, Math.max(0.05, high / 48));
	const { told } = falls;
	const foot = [...falls.foot, ...falls.seeps];
	const wide = falls.foot.at(-1)!.u;
	const feet = Array.from({ length: FEET }, (_, k) => {
		const at = foot[Math.round((k / (FEET - 1)) * (foot.length - 1))]!;
		return new Vector4(
			at.x,
			0,
			at.z,
			(wide + (falls.seeps.at(-1)?.u ?? 0)) / FEET,
		);
	});
	const middle = foot
		.reduce((sum, { x, z }) => sum.add(new Vector3(x, 0, z)), new Vector3())
		.divideScalar(foot.length);
	// (A lump of a small fall is as much shorter in time as that is.)
	const beats = Math.round(128 * Math.min(2.4, Math.sqrt(97 / high)));
	const own = {
		uTorn: { value: torn },
		uVeil: { value: veil },
		uStrings: {
			value: 0.75 * Math.min(1, Math.max(0, (34 - high) / 22)),
		},
		uBeats: {
			value: new Vector3(
				beats,
				Math.round(beats * 1.5),
				Math.round(beats * 0.6),
			),
		},
		uFall: { value: 0 },
		uLumps: { value: large },
		uSpray: { value: told.spray },
		uDeep: {
			value: new Vector3(...deep),
		},
		uThin: { value: new Vector3(...thin) },
		uShut: { value: shut },
		uUsed: { value: new Vector2(...used) },
		uEnds: { value: ends },
		uRills: { value: Math.min(0.62, 0.3 + high / 160) },
		uHigh: { value: high },
		uUp: { value: up },
		uFoot: { value: feet },
		/** Where its meshes have been moved to. */
		uAt: { value: new Vector2() },
		uWets: { value: high * Math.min(0.5, 0.12 + (0.6 * wide) / high) },
		uBow: { value: new Vector4(middle.x, up + high * 0.75, middle.z, 1) },
		uBowSize: { value: 0 },
	};
	own.uBowSize.value =
		Math.max(
			...foot.map(({ x, z }) => Math.hypot(x - middle.x, z - middle.z)),
		) +
		high * 0.9;
	const uniforms = { ...shared, ...own };
	const skin = (aside: number, as?: "BEHIND" | "SEEPS") =>
		new ShaderMaterial({
			uniforms: {
				...uniforms,
				uAside: { value: aside },
				// (What seeps out of rock is little water: its lumps are small.)
				...(as === "SEEPS" && { uLumps: { value: large * 0.3 } }),
			},
			...(as && { defines: { [as]: "" } }),
			vertexShader: fallVertex,
			fragmentShader: fallFragment(light),
			transparent: true,
			// (From within the hollow it comes before the other, which is still to be drawn.)
			depthWrite: as !== "BEHIND",
			side: DoubleSide,
		});
	const meshes: Mesh[] = [];
	const add = (mesh: Mesh, order = 0) => {
		// (Water is not of metal where all else is.)
		if (order) overMetal(mesh.material as ShaderMaterial, false);
		mesh.position.y = up;
		mesh.renderOrder = order && order + after;
		mesh.frustumCulled = false;
		meshes.push(mesh);
		return mesh;
	};
	const built = rock && rocky(rock);
	/** (With no rock it is built up from what stands there.) */
	function rocky({ kind, weathering, parted }: NonNullable<typeof rock>) {
		const bare = `${light}\n${rockyGlsl(FEET)}\n${weatheringGlsl({ runs: 0.02 * high + 0.5, wet: "wetBy(world)", sky: "skyOver(world)", ...weathering })}`;
		// (Its marks are as large as the blocks it is broken into, as far as one sees it from.)
		const crags = createSceneCrags({
			uniforms,
			kind,
			soft: 0.55,
			light: bare,
			parted: { finer: 1.9 / Math.max(0.4, large * 3), ...parted },
		});
		const cliff = add(crags.build(face ?? cragOf(falls.cliff!)));
		if (face) cliff.position.y = 0;
		const rocks =
			falls.fallen &&
			createSceneRocks({
				uniforms,
				light: bare,
				...(parted?.blocks && { blocks: Math.min(1.2, parted.blocks * 0.4) }),
			});
		const fallen = rocks?.place(falls.fallen!);
		fallen?.position.setY(up);
		return { cliff, crags, rocks, fallen };
	}
	const pool = add(
		new Mesh(
			geometryOf(falls.pool),
			new ShaderMaterial({
				uniforms,
				vertexShader: poolVertex,
				fragmentShader: poolFragment(light),
				transparent: ends > 0 || !!foam,
				...(foam && {
					defines: { FOAM: "" },
					depthWrite: false,
					// (It lies on water that is there already: just before it.)
					polygonOffset: true,
					polygonOffsetFactor: -1,
					polygonOffsetUnits: -4,
				}),
			}),
		),
		ORDER.pool,
	);
	add(new Mesh(geometryOf(falls.behind), skin(4.8, "BEHIND")), ORDER.behind);
	add(new Mesh(geometryOf(falls.sheet), skin(0)), ORDER.sheet);
	if (falls.springs)
		add(new Mesh(geometryOf(falls.springs), skin(2.6, "SEEPS")), ORDER.springs);
	if (falls.spray.length)
		add(sprayMesh(falls.spray, uniforms, light), ORDER.spray);
	if (told.spray > 0.05) {
		const bow = new Mesh(
			new PlaneGeometry(2, 2),
			new ShaderMaterial({
				uniforms,
				vertexShader: bowVertex,
				fragmentShader: bowFragment(light),
				transparent: true,
				depthWrite: false,
				side: DoubleSide,
				blending: CustomBlending,
				blendEquation: AddEquation,
				blendSrc: OneFactor,
				blendDst: OneFactor,
			}),
		);
		add(bow, ORDER.bow).position.y = 0;
	}
	return {
		meshes: [...meshes, ...(built?.fallen ? [built.fallen] : [])],
		pool,
		/** What of it throws shadows. */
		cliff: built?.cliff,
		/** What a picture at that second is drawn with, from `eye`. */
		at(second: number, eye: readonly [number, number, number]) {
			own.uFall.value = ((second % ROUND) + ROUND) % ROUND;
			own.uAt.value.set(pool.position.x, pool.position.z);
			const x = middle.x + pool.position.x;
			const z = middle.z + pool.position.z;
			const { y } = own.uBow.value;
			const far = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
			own.uBow.value.set(x, y, z, far);
		},
		dispose() {
			for (const { geometry, material } of meshes) {
				geometry.dispose();
				(material as ShaderMaterial).dispose();
			}
			built?.crags.dispose();
			built?.rocks?.dispose();
			painted?.dispose();
		},
	};
}
