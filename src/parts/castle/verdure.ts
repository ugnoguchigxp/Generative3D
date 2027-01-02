/** Grass, low plants and rocks round a castle: the shared ones (../grass, ../undergrowth, ../rocks), where one walks. */
import { Group, Mesh, Vector3, type IUniform } from "three";
import type { Castle } from "../../algorithms/castle";
import { type Herb, strewnOf } from "../../algorithms/castle/strewn";
import { randomOf } from "../../algorithms/random";
import { weatheringGlsl } from "../crags/glsl";
import { createGrass, type GroundUnder } from "../grass/three";
import { scatter } from "../rocks/scatter";
import type { Rock } from "../rocks/surface";
import { createSceneRocks } from "../rocks/three";
import { createSceneUndergrowth, type PlantGroup } from "../undergrowth/three";
import { VERGE } from "./land-glsl";
import { castleLight, nearMap } from "./light-glsl";
import type { Stone } from "./stone";

const herbs = ["fern", "shrub", "reed", "white", "yellow"] as const;
/** Whoever looks from higher over the ground than this sees no blade of grass. */
const HIGH = 38;

export function createVerdure(shared: Record<string, IUniform>, stone: Stone) {
	const grass = createGrass({
		uniforms: shared,
		verge: VERGE,
		shadow: nearMap,
	});
	// (A low sun shines right through them: less of it, or they would glow like lamps before walls in the shade.)
	const through = { value: 1 };
	const low = createSceneUndergrowth({
		uniforms: { ...shared, uSunStrength: through },
		light: castleLight,
	});
	const rocks = createSceneRocks({
		uniforms: shared,
		light: `
${castleLight}
uniform vec3 uRockTint;
${weatheringGlsl({ moss: 0.4, turf: 0.35, tide: 0, lichen: 0.8 })}
Rock tinted(Rock rock) { rock.colour *= uRockTint; return rock; }
#define lit(rock, world) lit(tinted(rock), world, rock.normal)
`,
		blocks: 1.6,
	});
	let season = Number.NaN;
	return {
		of(c: Castle, under: GroundUnder) {
			const { plants, rocks: lying } = strewnOf(c);
			const group = new Group();
			const patches = new Map<Herb, PlantGroup>();
			for (const herb of herbs) {
				const own = plants.filter((p) => p.herb === herb);
				const placed = low.place(
					herb,
					own.flatMap(({ at, size, turn, chance }) => [
						at[0],
						at[1] - 0.03,
						at[2],
						size,
						turn,
						chance,
						0.85 + 0.3 * ((chance * 7) % 1),
						0.9 + 0.3 * ((chance * 13) % 1),
					]),
				);
				patches.set(herb, placed);
				for (const { mesh } of placed.patches) group.add(mesh);
			}
			const random = randomOf(c.seed, 223);
			const laid: Rock[] = lying.flatMap(({ at, across, pattern }) =>
				scatter({
					kind: "limestone",
					pattern,
					at,
					across,
					random,
					ground: c.ground,
				}),
			);
			const stones = laid.length ? rocks.place(laid) : undefined;
			const casters = new Group();
			for (const mesh of stones?.children ?? [])
				casters.add(new Mesh((mesh as Mesh).geometry, stone.cast));
			if (stones) group.add(stones);
			grass.reset();
			group.add(grass.mesh);
			const way = new Vector3();
			return {
				group,
				/** What casts a shadow of all that. */
				casters,
				/** Before each picture: what of it is seen from there. */
				show(
					eye: Vector3,
					matrix: { elements: ArrayLike<number> },
					now: number,
				) {
					through.value =
						(shared.uSunStrength!.value as number) *
						Math.min(1, 0.42 + (shared.uSunDir!.value as Vector3).y);
					const near = eye.y - c.ground(eye.x, eye.z) < HIGH;
					grass.mesh.visible = near;
					if (now !== season) low.season((season = now));
					for (const [herb, own] of patches) low.show(own, herb, eye.x, eye.z);
					if (!near) return;
					way.set(-matrix.elements[8]!, 0, -matrix.elements[10]!);
					grass.update({
						eye: [eye.x, eye.z],
						forward: [way.x, way.z],
						base: [0, 0],
						ground: under,
					});
				},
				/** From under the water no grass is seen. */
				hidden: grass.mesh,
				dispose() {
					for (const own of patches.values()) low.clear(own);
					if (stones) rocks.clear(stones);
					grass.mesh.removeFromParent();
					group.removeFromParent();
				},
			};
		},
		dispose() {
			grass.dispose();
			low.dispose();
			rocks.dispose();
		},
	};
}
