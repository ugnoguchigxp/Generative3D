import type { Kit } from "./kit";
import { voyager } from "./voyager";
import { curiosity } from "./curiosity";
import { hubble } from "./hubble";
import { webb } from "./webb";
import { station } from "./station";
import { starlink } from "./starlink";

const builders = {
	voyager,
	curiosity,
	hubble,
	jwst: webb,
	iss: station,
	starlink,
};
export type Spacecraft = keyof typeof builders;
export const isSpacecraft = (of: string): of is Spacecraft =>
	Object.hasOwn(builders, of);

// Reference width and height in metres, before adding outlying antennas and booms.
export const dimensions: Record<Spacecraft, [number, number]> = {
	voyager: [3.7, 3.8],
	curiosity: [2.7, 2.2],
	hubble: [4.2, 13.3],
	jwst: [14.162, 10.5],
	iss: [4.4, 14.6],
	starlink: [4.1, 0.62],
};

export function spacecraft(
	k: Kit,
	name: Spacecraft,
	width: number,
	height: number,
	seed: number,
) {
	builders[name](k, seed);
	const body = k.body();
	const [w, h] = dimensions[name];
	const across = width / w,
		up = height / h;
	if (across === 1 && up === 1) return body;

	// Only yaw in the rest pose. A wheel or mirror mesh can have many instances.
	const meshes = new Set([body.surfaces]);
	for (const child of body.children) {
		const [x, y, z] = child.point;
		child.point = [x * across, y * up, z * across];
		meshes.add(child.surfaces);
	}
	for (const surfaces of meshes)
		for (const {
			shape: { position, normal },
		} of surfaces)
			for (let i = 0; i < position.length; i += 3) {
				position[i] = position[i]! * across;
				position[i + 1] = position[i + 1]! * up;
				position[i + 2] = position[i + 2]! * across;
				if (up === across) continue;
				const x = normal[i]!,
					y = (normal[i + 1]! * across) / up,
					z = normal[i + 2]!;
				const length = Math.hypot(x, y, z);
				normal.set([x / length, y / length, z / length], i);
			}
	return body;
}
