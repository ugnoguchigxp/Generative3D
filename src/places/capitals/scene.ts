import { Vector3 } from "three";
import { floor, type Capital } from "../../algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	streetBlock,
	streetFloor,
} from "../../algorithms/grounds/capitals/street";
import { createCapital } from "../../parts/han-market/three";

type Block = ReturnType<typeof streetBlock>;
/** The farthest missing frontage is at least 192 m away, beyond the mist in either direction. */
const reach = 3;
function surroundings(p: Capital) {
	const blocks = new Map<number, Block>();
	function around(centre: number) {
		for (const n of blocks.keys())
			if (Math.abs(centre - n) > reach) blocks.delete(n);
		const all: Block["all"] = [],
			trees: Block["trees"] = [];
		for (let n = centre - reach; n <= centre + reach; n++) {
			let block = blocks.get(n);
			if (!block) {
				block = streetBlock(p, n);
				blocks.set(n, block);
			}
			const dz = (centre - n) * blockLength;
			for (const part of block.all) all.push({ ...part, z: part.z + dz });
			for (const tree of block.trees) trees.push({ ...tree, z: tree.z + dz });
		}
		return { all, trees, h: p.h, blockLength };
	}
	return { around, blocks };
}

export type Site = {
	town: Capital;
	street?: boolean;
	at?: readonly [x: number, z: number];
};
/** The caller owns the camera, lights and motion. Eye and ground queries use metres from the chosen origin. */
export async function createCapitalPlace(
	site: Site,
	stock?: Parameters<typeof createCapital>[1],
) {
	let { town, street = false, at: [ox, oz] = [0, 0] } = site;
	let stretch = street ? surroundings(town) : undefined;
	let centre = street ? blockAt(oz) : 0;
	const model = await createCapital(
		stretch ? stretch.around(centre) : town,
		stock,
	);
	const local = new Vector3();
	function position() {
		model.group.position.set(-ox, 0, -oz - centre * blockLength);
	}
	position();
	function keep(z: number) {
		if (!stretch) return false;
		const n = blockAt(z + oz);
		if (n === centre) return false;
		centre = n;
		model.update(stretch.around(n));
		position();
		return true;
	}
	function set(next: Site) {
		const change = next.town !== town || !!next.street !== street;
		({ town, street = false, at: [ox, oz] = [0, 0] } = next);
		if (change) {
			stretch = street ? surroundings(town) : undefined;
			centre = street ? blockAt(oz) : 0;
			model.update(stretch ? stretch.around(centre) : town);
		} else keep(0);
		position();
	}
	return {
		group: model.group,
		set,
		/** Diagnostics without exposing the cache or retaining a history of the walk. */
		get blocks() {
			return Array.from(stretch?.blocks.keys() ?? []).sort((a, b) => a - b);
		},
		groundAt(x: number, z: number) {
			return (street ? streetFloor : floor)(town, x + ox, z + oz);
		},
		view(eye: Vector3, signs = true) {
			const changed = keep(eye.z);
			model.view(local.copy(eye).sub(model.group.position), false, signs);
			return changed;
		},
		dispose() {
			stretch = undefined;
			model.dispose();
		},
	};
}
