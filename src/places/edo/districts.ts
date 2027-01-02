/** A moving, three-block window over Edo. Nothing here chooses the walker’s route. */
import { Group, Vector3, type Texture } from "three";
import { edoBlock, span, type Edition } from "../../algorithms/japan-streets";
import { shopSigns } from "./finish";
import { edoLight, edoRow, type edoModels } from "./scene";

export function edoBlocks(
	models: Awaited<ReturnType<typeof edoModels>>,
	reflection: { value: Texture | null },
) {
	const sheet = shopSigns();
	const group = new Group();
	const eye = new Vector3();
	type Section = { row: ReturnType<typeof edoRow>; ready: boolean };
	const blocks = new Map<bigint, Section>();
	let land: number | undefined;
	let version: Edition | undefined;
	let centre: bigint | undefined;
	function clear() {
		for (const { row } of blocks.values()) row.dispose();
		blocks.clear();
	}
	return {
		group,
		/** Finish all visible sections for a direct view. New distant blocks are otherwise built incrementally. */
		update(
			seed: number,
			index: bigint,
			at: Vector3,
			still: boolean,
			edition: Edition,
		) {
			const changed = land !== seed || version !== edition;
			let dirty = changed || index !== centre;
			if (changed) clear();
			version = edition;
			land = seed;
			centre = index;
			for (const [i, b] of blocks) {
				if (i < index - 1n || i > index + 1n) {
					b.row.dispose();
					blocks.delete(i);
				}
			}
			let pending = false;
			for (const i of [index, index - 1n, index + 1n]) {
				let b = blocks.get(i);
				if (!b) {
					const row = edoRow(
						edoBlock(i, seed, edition),
						models,
						sheet,
						reflection,
						"both",
						{ flip: i % 2n === 0n ? 1 : -1 },
					);
					b = { row, ready: false };
					blocks.set(i, b);
				}
				const { row } = b;
				const shift = Number(i - index) * span;
				row.buildings.position.x = shift;
				if (!b.ready) {
					// Finish immediately on a jump or reversal into a block still being prepared.
					const near = Math.abs(at.x - shift) < span;
					do {
						b.ready = row.prepare();
					} while ((still || near) && !b.ready);
					if (b.ready) {
						group.add(row.buildings);
						dirty = true;
					} else pending = true;
				}
				if (b.ready) {
					eye.copy(at);
					eye.x -= shift;
					row.update(eye);
				}
			}

			return { dirty, pending, count: blocks.size };
		},
		dispose() {
			clear();
			sheet.dispose();

			for (const group of Object.values(models))
				for (const g of Object.values(group)) g.dispose();
		},
	};
}

/** The stand-alone walk has its own afternoon light. */
export function edoDistricts(...args: Parameters<typeof edoBlocks>) {
	const blocks = edoBlocks(...args);
	const light = edoLight(145, 63, 0.033);
	light.scene.add(blocks.group);
	return {
		scene: light.scene,
		update(...values: Parameters<typeof blocks.update>) {
			const state = blocks.update(...values);
			light.update(values[2]);
			return state;
		},
		dispose() {
			blocks.dispose();
			light.dispose();
		},
	};
}
