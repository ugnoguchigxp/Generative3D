/**
 * A place with seats all round, a ground or a hall, for three.js. Its seats are bands along the rows from afar, and its
 * small things are plain; call `near` as the camera moves, and those about it are drawn as they are close by. The trees
 * outside are the shared ones (../trees/grove.ts), from afar their pictures; benches and lamps are whatever things it is given.
 */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DirectionalLight,
	Group,
	HemisphereLight,
	InstancedMesh,
	type Material,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	type MeshLambertMaterial,
	MeshStandardMaterial,
	SpotLight,
	SRGBColorSpace,
	Vector3,
} from "three";
import {
	type Many,
	type Mesh as Shape,
	type Stadium,
	type Shared,
	type TreeKind,
	type Stuff,
	stuffs,
} from "../../algorithms/stadium";
import { stuffOf } from "../household/kinds";
import { groveTree, type TreePart } from "../trees/grove";
import type { Block, Seats } from "../../algorithms/stadium/seats";
import { geometryOf, indexOf, taking } from "./three";

/**
 * So many real seats are drawn at the most, and none further off than `metres`: those nearer than `rows` with all their
 * faces, and as many as `fine`, nearer than `arm`, as they are from an arm's length.
 */
export const NEAR = { seats: 6000, metres: 48, rows: 16, fine: 320, arm: 9 };

/** What a place to be looked at is made of (../../algorithms/stadium, ../../algorithms/gym): its shapes by layers, and its seats. */
export type Seated<L extends string> = {
	shapes: Readonly<Record<L, Shape>>;
	seats: Seats;
	many: readonly (Omit<Many, "layer"> & { layer: L })[];
	shared: readonly Shared[];
	lamps: Stadium["lamps"];
};
/** From there all things are as they are from far away. */
const AFAR = new Vector3(0, 1e5, 0);
export type SeatedModel<L extends string> = {
	group: Group;
	/** Shows or hides a layer: without what is over it one looks in from above. */
	show(layer: L, on: boolean): void;
	/** Draws the seats and the small things about a place as they are close by. Gives how many seats they are. */
	near(eye: Vector3): number;
	/** How strong the day is, and the place's own lamps: by day 1 and 0, by night 0.04 and 1. */
	light(day: number, lamps: number): void;
	/** The sun, for whoever wants it to cast shadows. */
	sun: DirectionalLight;
	dispose(): void;
};
function materialsOf() {
	return Object.fromEntries(
		stuffs.map((stuff): [Stuff, Material] => {
			if (stuff === "glow")
				return [stuff, new MeshBasicMaterial({ vertexColors: true })];
			const [roughness, metalness] = taking[stuff];
			return [
				stuff,
				new MeshStandardMaterial({
					vertexColors: true,
					roughness,
					metalness,
					// (One sees through a net, and a sheet of a roof lets some of the day in.)
					...(stuff === "net" && {
						transparent: true,
						opacity: 0.2,
						depthWrite: false,
					}),
					...(stuff === "film" && {
						emissive: new Color("#8f8d86"),
						emissiveIntensity: 0.35,
					}),
				}),
			];
		}),
	) as Record<Stuff, Material>;
}
/** Where some of one thing stand, and from where on each is drawn in another way, or not at all (`Many` has the same). */
type Crowd = Pick<Many, "at" | "size" | "near" | "until" | "front"> & {
	fine: readonly InstancedMesh[];
	plain?: readonly InstancedMesh[];
};
/** What stands in many places: those near by with all that there is to them, the others plain, or not at all. */
function crowd({
	at,
	size,
	near,
	until = Infinity,
	front,
	fine,
	plain,
}: Crowd) {
	const many = at.length / 4;
	// Each one's matrix is made once, and only copied from then on; so is its tint, if they are not all alike.
	const all = new Float32Array(many * 16);
	const [place, wide] = [new Matrix4(), new Vector3()];
	for (let i = 0; i < many; i++) {
		place.makeRotationY(at[i * 4 + 3]!);
		if (size) place.scale(wide.fromArray(size, i * 3));
		place
			.setPosition(at[i * 4]!, at[i * 4 + 1]!, at[i * 4 + 2]!)
			.toArray(all, i * 16);
	}
	// (Until one says from where it is looked at, it is looked at from afar.)
	const first = near === undefined ? fine : until === Infinity && plain;
	const meshes = [...fine, ...(plain ?? [])];
	const tints = meshes.map((mesh) => mesh.instanceColor?.array.slice());
	for (const mesh of meshes) {
		const shown = first && first.includes(mesh);
		mesh.count = shown ? many : 0;
		if (shown) mesh.instanceMatrix.array.set(all);
		if (near !== undefined) mesh.frustumCulled = false;
		// (What is flat on a wall, or there only from near by, has no shadow that one would see.)
		mesh.castShadow = !front && (near === undefined || !!plain);
		mesh.receiveShadow = true;
	}
	/** Which of the two each is drawn with: 0 is neither. */
	const now = new Uint8Array(many).fill(
		first === fine ? 1 : first === plain ? 2 : 0,
	);
	const look = (eye: Vector3) => {
		if (near === undefined && !front) return;
		let changed = false;
		for (let i = 0; i < many; i++) {
			const x = eye.x - at[i * 4]!;
			const z = eye.z - at[i * 4 + 2]!;
			const off = Math.hypot(x, eye.y - at[i * 4 + 1]!, z);
			const turn = at[i * 4 + 3]!;
			const own =
				front && x * Math.sin(turn) + z * Math.cos(turn) < 0
					? 0
					: near === undefined || off < near
						? 1
						: plain && off < until
							? 2
							: 0;
			if (own === now[i]) continue;
			now[i] = own;
			changed = true;
		}
		if (!changed) return;
		for (const [k, mesh] of meshes.entries()) {
			const drawn = k < fine.length ? 1 : 2;
			const tint = tints[k];
			let n = 0;
			for (let i = 0; i < many; i++) {
				if (now[i] !== drawn) continue;
				mesh.instanceMatrix.array.set(
					all.subarray(i * 16, i * 16 + 16),
					n * 16,
				);
				if (tint)
					mesh.instanceColor!.array.set(tint.subarray(i * 3, i * 3 + 3), n * 3);
				n++;
			}
			mesh.count = n;
			mesh.instanceMatrix.needsUpdate = true;
			if (tint) mesh.instanceColor!.needsUpdate = true;
		}
	};
	return { meshes, look };
}

/** A tree is drawn whole so near, and as its pictures from there on; a bench or a lamp is seen so far. */
export const SHOWN = { tree: 42, bench: 90, lamppost: 110 };
/** What a thing (../../things) is made of: this much of it is all that is needed here. */
export type GivenThing = {
	parts: readonly {
		name: string;
		stuff: Parameters<typeof stuffOf>[0];
		shape: Pick<Many["shape"], "position" | "normal" | "index">;
	}[];
};
export type GivenThings = Partial<
	Record<Exclude<Shared["what"], "tree">, GivenThing>
>;
/** A tree takes half a second to grow and to be pictured, and is the same in every ground: each kind is made once. */
const grown = new Map<
	TreeKind,
	Pick<ReturnType<typeof groveTree>, "size" | "whole"> & { afar: TreePart }
>();
function treeOf(kind: TreeKind) {
	const before = grown.get(kind);
	if (before) return before;
	const { size, whole, afar } = groveTree(kind);
	const own = { size, whole, afar: afar() };
	grown.set(kind, own);
	return own;
}
/** The shared things in their places: the trees of their own accord, the others if they were given. */
function sharedCrowd(own: Shared, things: GivenThings) {
	const many = own.at.length / 4;
	const meshOf = ({ geometry, material, tint, paint }: TreePart) => {
		const mesh = new InstancedMesh(geometry, material, many);
		for (let i = 0; i < many; i++) mesh.setColorAt(i, tint(i));
		if (paint) mesh.onBeforeRender = mesh.onBeforeShadow = paint;
		return mesh;
	};
	if (own.what === "tree") {
		const tree = treeOf(own.kind!);
		const fine = tree.whole.map(meshOf);
		const plain = [meshOf(tree.afar)];
		for (const mesh of fine) mesh.name = `tree-${own.kind}`;
		plain[0]!.name = `tree-${own.kind}-far`;
		const size = new Float32Array(many * 3);
		for (let i = 0; i < many; i++)
			size.set(tree.size(own.high![i]!, own.at[i * 4 + 3]!), i * 3);
		const made = crowd({ at: own.at, size, near: SHOWN.tree, fine, plain });
		// (The pictures of a tree stand through one another, and would lie in their own shadow.)
		plain[0]!.receiveShadow = false;
		return made;
	}
	const thing = things[own.what];
	if (!thing) return;
	const fine = thing.parts.map(({ stuff, shape }) => {
		const geometry = new BufferGeometry();
		geometry.setAttribute("position", new BufferAttribute(shape.position, 3));
		geometry.setAttribute("normal", new BufferAttribute(shape.normal, 3));
		geometry.setIndex(indexOf(shape.index, shape.position.length / 3));
		const { colour, rough, metal, lit } = stuffOf(stuff);
		const [r, g, b] = colour.map((c) => c / 255) as [number, number, number];
		const color = new Color().setRGB(r, g, b, SRGBColorSpace);
		const mesh = new InstancedMesh(
			geometry,
			lit
				? new MeshBasicMaterial({ color })
				: new MeshStandardMaterial({
						color,
						roughness: rough,
						metalness: metal ? 0.6 : 0,
					}),
			many,
		);
		mesh.name = own.what;
		return mesh;
	});
	return crowd({ at: own.at, near: SHOWN[own.what], fine });
}
/** All of it for three.js. */
export function seatedModel<L extends string>(
	own: Seated<L>,
	{
		lamps = true,
		things = {},
		flat = [],
		inside = () => false,
		day: [full, sky0] = [3, 1.5],
	}: {
		lamps?: boolean;
		/** A bench and a lamp of ../../things, for the places that there are for them; without them nothing stands there. */
		things?: GivenThings;
		/** The layers that throw no shadow: what lies flat, and what the day comes through. */
		flat?: readonly L[];
		/** Whether one is within its walls, and sees the trees outside through its windows at the most. */
		inside?: (eye: Vector3) => boolean;
		/** How strong the sun and the sky are by day. */
		day?: readonly [sun: number, sky: number];
	} = {},
): SeatedModel<L> {
	const layers = Object.keys(own.shapes) as L[];
	const group = new Group();
	const materials = materialsOf();
	const all: BufferGeometry[] = [];
	const shown = {} as Record<L, Group>;
	for (const layer of layers) {
		const part = new Group();
		part.name = layer;
		shown[layer] = part;
		group.add(part);
		if (layer === "seats" || !own.shapes[layer].index.length) continue;
		const { geometry, used } = geometryOf(own.shapes[layer]);
		all.push(geometry);
		const mesh = new Mesh(
			geometry,
			used.map((stuff) => materials[stuff]),
		);
		mesh.receiveShadow = true;
		mesh.castShadow = !flat.includes(layer);
		part.add(mesh);
	}
	const seatsIn = shown["seats" as L];
	const [place, tone] = [new Matrix4(), new Color()];
	const many: InstancedMesh[] = [];
	const crowds = own.many.map((one) => {
		const meshOf = (shape: Many["shape"], name: string) => {
			const { geometry, used } = geometryOf(shape);
			all.push(geometry);
			const mesh = new InstancedMesh(
				geometry,
				used.map((stuff) => materials[stuff]),
				one.at.length / 4,
			);
			mesh.name = name;
			return mesh;
		};
		const made = crowd({
			...one,
			fine: [meshOf(one.shape, one.name)],
			...(one.far && { plain: [meshOf(one.far, `${one.name}-far`)] }),
		});
		many.push(...made.meshes);
		shown[one.layer].add(...made.meshes);
		return made;
	});
	const lent: InstancedMesh[] = [];
	const trees: typeof crowds = [];
	for (const one of own.shared) {
		const made = sharedCrowd(one, things);
		if (!made) continue;
		(one.what === "tree" ? trees : crowds).push(made);
		lent.push(...made.meshes);
		many.push(...made.meshes);
		shown["outside" as L].add(...made.meshes);
	}

	// The bands, all of one material, so that a block can be left out of their index.
	const { seats } = own;
	const plain = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.85,
	});
	const bands = geometryOf(seats.bands).geometry;
	bands.clearGroups();
	const index = seats.bands.index;
	bands.setIndex(indexOf(index, seats.bands.position.length / 3));
	all.push(bands);
	const far = new Mesh(bands, plain);
	far.receiveShadow = true;
	far.castShadow = true;
	seatsIn.add(far);
	const real = (shape: Many["shape"], most: number) => {
		const { geometry } = geometryOf(shape);
		geometry.clearGroups();
		all.push(geometry);
		const mesh = new InstancedMesh(geometry, plain, Math.max(1, most));
		mesh.count = 0;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		seatsIn.add(mesh);
		many.push(mesh);
		return mesh;
	};
	const most = Math.min(NEAR.seats, seats.at.length / 4);
	const closest = real(seats.fine, NEAR.fine);
	const close = real(seats.shape, most);
	const some = real(seats.plain, most);
	let drawn = "";
	const last = new Vector3(Infinity, 0, 0);
	const near = (eye: Vector3) => {
		const off = ({ middle: [x, y, z], reach }: Block) =>
			Math.hypot(x - eye.x, y - eye.y, z - eye.z) - reach;
		let left = NEAR.seats;
		const chosen = new Set(
			seats.blocks
				.map((block, i) => ({ block, i, off: off(block) }))
				.filter((it) => it.block.count && it.off < NEAR.metres)
				.toSorted((a, b) => a.off - b.off)
				.filter(({ block }) => {
					left -= block.count;
					return left >= 0;
				})
				.map(({ i }) => i),
		);
		const key = [...chosen].join();
		const moved = !(last.distanceTo(eye) < 1);
		if (!moved && key === drawn)
			return closest.count + close.count + some.count;
		if (moved) {
			last.copy(eye);
			for (const { look } of crowds) look(eye);
			const from = inside(eye) ? AFAR : eye;
			for (const { look } of trees) look(from);
		}
		drawn = key;
		for (const mesh of [closest, close, some]) mesh.count = 0;
		let k = 0;
		const list = bands.index!;
		for (const [b, block] of seats.blocks.entries()) {
			if (!chosen.has(b)) {
				const [from, count] = block.band;
				for (let i = 0; i < count; i++) list.array[k++] = index[from + i]!;
				continue;
			}
			const [, [r, g, b2]] = block.tint;
			for (let i = block.from; i < block.from + block.count; i++) {
				const at = i * 4;
				const [x, y, z] = [seats.at[at]!, seats.at[at + 1]!, seats.at[at + 2]!];
				const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
				const mesh =
					far < NEAR.arm && closest.count < NEAR.fine
						? closest
						: far < NEAR.rows
							? close
							: some;
				const k2 = mesh.count++;
				mesh.setMatrixAt(
					k2,
					place.makeRotationY(seats.at[at + 3]!).setPosition(x, y, z),
				);
				// (No two have faded alike.)
				const by = 0.93 + (((i * 7919) % 101) / 101) * 0.12;
				mesh.setColorAt(k2, tone.setRGB(r * by, g * by, b2 * by, "srgb"));
			}
		}
		list.needsUpdate = true;
		bands.setDrawRange(0, k);
		for (const mesh of [closest, close, some]) {
			mesh.instanceMatrix.needsUpdate = true;
			if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		}
		return closest.count + close.count + some.count;
	};

	const sky = new HemisphereLight(0xdfe9f5, 0x7c7a68, sky0);
	const sun = new DirectionalLight(0xfff1dd, full);
	sun.position.set(120, 170, 110);
	group.add(sky, sun, sun.target);
	const held: { light: SpotLight; most: number }[] = [];
	if (lamps)
		for (const { at, to, colour, strength, spread } of own.lamps) {
			const light = new SpotLight(
				new Color(...colour),
				0,
				0,
				Math.min(1.5, spread),
				0.6,
			);
			light.position.set(...at);
			if (to) light.target.position.set(...to);
			group.add(light, light.target);
			held.push({ light, most: strength / 220 });
		}
	return {
		group,
		sun,
		show: (layer, on) => void (shown[layer].visible = on),
		near,
		light(day, lit) {
			sun.intensity = full * day;
			sky.intensity = sky0 * Math.max(day, 0.05);
			for (const { light, most } of held) {
				light.intensity = most * lit;
				// (One that is out would be reckoned with all the same, for every dot of the picture.)
				light.visible = lit > 0;
			}
		},
		dispose() {
			for (const geometry of all) geometry.dispose();
			// (Of a tree that is kept only what the graphics card has is given back: it is sent there again when it is drawn.)
			for (const { geometry, material } of lent) {
				geometry.dispose();
				const own = material as MeshLambertMaterial;
				own.map?.dispose();
				own.dispose();
			}
			for (const material of Object.values(materials)) material.dispose();
			plain.dispose();
			for (const mesh of many) mesh.dispose();
			for (const { light } of held) light.dispose();
			sun.dispose();
			sky.dispose();
		},
	};
}
