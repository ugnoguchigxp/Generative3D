/** A venue (../../algorithms/venue) for three.js: what it is built of, its seats each drawn from one, and its own lights. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Group,
	HemisphereLight,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PointLight,
	SpotLight,
} from "three";
import {
	type Layer,
	layers,
	type Mesh as Shape,
	type Stuff,
	stuffs,
	type Venue,
} from "../../algorithms/venue";

/** How each stuff takes the light: rough, and how much of a metal it is. */
export const taking: Record<
	Exclude<Stuff, "glow">,
	readonly [rough: number, metal: number]
> = {
	plaster: [0.88, 0],
	wood: [0.62, 0],
	cloth: [0.97, 0],
	metal: [0.5, 0.45],
	gilt: [0.42, 0.55],
	stone: [0.92, 0],
	grass: [0.95, 0],
	earth: [0.97, 0],
	glass: [0.18, 0.1],
	film: [0.7, 0],
	net: [0.8, 0],
};
/** The colours are written as they are to be seen: what light is reckoned with is another number. */
function colours(tint: ArrayLike<number>) {
	const own = new Color();
	const out = new Uint16Array((tint.length / 3) * 4).fill(65535);
	for (let i = 0, k = 0; i < tint.length; i += 3, k += 4) {
		own.setRGB(tint[i]!, tint[i + 1]!, tint[i + 2]!, "srgb");
		out[k] = Math.round(own.r * 65535);
		out[k + 1] = Math.round(own.g * 65535);
		out[k + 2] = Math.round(own.b * 65535);
	}
	return new BufferAttribute(out, 4, true);
}
/** A normal is true to half a degree with one byte for each of its numbers. */
function ways(normal: ArrayLike<number>) {
	const out = new Int8Array((normal.length / 3) * 4);
	for (let i = 0, k = 0; i < normal.length; i += 3, k += 4)
		for (let j = 0; j < 3; j++) out[k + j] = Math.round(normal[i + j]! * 127);
	return new BufferAttribute(out, 4, true);
}
/** An index in numbers no longer than so many corners need. */
export const indexOf = (list: ArrayLike<number>, corners: number) =>
	new BufferAttribute(
		corners < 65536 ? Uint16Array.from(list) : Uint32Array.from(list),
		1,
	);
/** One geometry with a part for each stuff that is in it. A corner takes 24 bytes. */
export function geometryOf({ position, normal, index, extra }: Shape) {
	const { data } = extra.stuff!;
	const sorted = stuffs.map((): number[] => []);
	for (let i = 0; i < index.length; i += 3)
		sorted[data[index[i]!]!]!.push(index[i]!, index[i + 1]!, index[i + 2]!);
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(position, 3));
	geometry.setAttribute("normal", ways(normal));
	geometry.setAttribute("color", colours(extra.tint!.data));
	geometry.setIndex(indexOf(sorted.flat(), position.length / 3));
	let from = 0;
	const used: Stuff[] = [];
	sorted.forEach((own, i) => {
		if (!own.length) return;
		geometry.addGroup(from, own.length, used.length);
		used.push(stuffs[i]!);
		from += own.length;
	});
	return { geometry, used };
}

export type VenueModel = {
	group: Group;
	/** Shows or hides a layer: without `ceiling`, `rig` and `tower` one looks in from above. */
	show(layer: Layer, on: boolean): void;
	/**
	 * How strong the lamps over the stage and those of the room are. 1 is as they are given, for a picture whose bright
	 * places are brought down (three's `AgXToneMapping`); where nothing does that, a rock stage wants about 0.25.
	 */
	light(stage: number, room: number): void;
	dispose(): void;
};
/** All of it, seen from inside: walls have no outer side. `lamps` gives it lights of its own, eighteen at the most. */
export function venueModel(
	own: Venue,
	{ lamps = true }: { lamps?: boolean } = {},
): VenueModel {
	const group = new Group();
	const materials = Object.fromEntries(
		stuffs.map((stuff) => {
			if (stuff === "glow")
				return [stuff, new MeshBasicMaterial({ vertexColors: true })];
			const [roughness, metalness] = taking[stuff];
			return [
				stuff,
				new MeshStandardMaterial({ vertexColors: true, roughness, metalness }),
			];
		}),
	) as Record<Stuff, MeshBasicMaterial | MeshStandardMaterial>;
	const all: BufferGeometry[] = [];
	const shown = {} as Record<Layer, Mesh | undefined>;
	for (const layer of layers) {
		if (!own.shapes[layer].index.length) continue;
		const { geometry, used } = geometryOf(own.shapes[layer]);
		all.push(geometry);
		const mesh = new Mesh(
			geometry,
			used.map((stuff) => materials[stuff]),
		);
		mesh.name = layer;
		mesh.receiveShadow = true;
		mesh.castShadow = layer !== "ceiling" && layer !== "floor";
		shown[layer] = mesh;
		group.add(mesh);
	}
	const rows: InstancedMesh[] = [];
	const [place, tone] = [new Matrix4(), new Color()];
	for (const { kind, shape, at } of own.chairs) {
		const { geometry, used } = geometryOf(shape);
		all.push(geometry);
		const seats = new InstancedMesh(
			geometry,
			used.map((stuff) => materials[stuff]),
			at.length,
		);
		seats.name = kind;
		at.forEach((seat, i) => {
			seats.setMatrixAt(
				i,
				place.makeRotationY(seat.turn).setPosition(...seat.at),
			);
			// (No two covers have faded alike.)
			seats.setColorAt(
				i,
				tone.setScalar(0.88 + 0.12 * (((i * 7919) % 101) / 100)),
			);
		});
		seats.castShadow = seats.receiveShadow = true;
		rows.push(seats);
		group.add(seats);
	}
	const lights: { light: SpotLight | PointLight; of: string; full: number }[] =
		[];
	const sky = new HemisphereLight(0xfff4e6, 0x6b5a4a, 0);
	if (lamps) {
		// What the walls throw back, all in one.
		sky.intensity = own.values.finish === "black" ? 0.35 : 0.8;
		group.add(sky);
		for (const { of, at, to, colour, strength, spread } of own.lamps) {
			const tint = new Color(...colour);
			const light = to
				? new SpotLight(tint, 0, 0, Math.min(1.5, spread), 0.6)
				: new PointLight(tint, 0);
			light.position.set(...at);
			group.add(light);
			if (light instanceof SpotLight) {
				light.target.position.set(...to!);
				group.add(light.target);
			}
			// (Nothing here adapts to the dark as an eye does: that is taken off beforehand.)
			lights.push({ light, of, full: strength / 40 });
		}
	}
	const base = sky.intensity;
	const model: VenueModel = {
		group,
		show(layer, on) {
			const mesh = shown[layer];
			if (mesh) mesh.visible = on;
		},
		light(stage, room) {
			for (const { light, of, full } of lights)
				light.intensity = full * (of === "stage" ? stage : room);
			sky.intensity = base * (0.25 + 0.75 * room);
		},
		dispose() {
			for (const geometry of all) geometry.dispose();
			for (const material of Object.values(materials)) material.dispose();
			for (const seats of rows) seats.dispose();
			for (const { light } of lights) light.dispose();
			sky.dispose();
		},
	};
	model.light(1, 1);
	return model;
}
