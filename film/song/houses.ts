/** 開封の川沿いと、山に近い平野。家の正面は +z、原点は敷地の中央。 */
import { lane, shop } from "../../src/algorithms/grounds/capitals/shops";
import { earth, lime } from "../../src/algorithms/grounds/capitals/timber";
import { doors, lattice } from "../../src/algorithms/grounds/han-market/halls";
import {
	Kit,
	beam,
	column,
	plaster,
	stone,
	wood,
} from "../../src/algorithms/grounds/han-market/kit";
import { roof } from "../../src/algorithms/grounds/han-market/roof";
import { basket, logs } from "../../src/algorithms/grounds/han-market/work";
import type { Placement } from "../../src/algorithms/grounds/han-market/site";

export type Lot = readonly [x: number, z: number, turn: number];
/** 平屋は低い石の基壇の上に三間。都の門と同じ瓦・垂木・建具を、民家の寸法で組む。 */
function home(k: Kit, style: number) {
	const w = [6.7, 6.1, 7.2][style]!;
	const eave = [2.98, 2.77, 3.1][style]!;
	const wall = [plaster, earth, lime][style]!;
	const front = 1.52;
	k.block(stone, 0, 0.04, 0, w + 0.26, 0.38, 4.68);
	k.block(stone, 0, 0.03, 2.55, 2.12, 0.19, 0.52);
	k.block(wall, 0, eave / 2 + 0.13, -0.28, w, eave - 0.2, 3.6);
	k.block(beam, 0, eave - 0.09, 0, w + 0.3, 0.25, 4.73);
	for (const s of [-1, 1]) {
		const side = k.local((s * w) / 2, 0, -0.28, (s * Math.PI) / 2);
		lattice(side, 0, 1.71, 0.01, 1.13, 0.9);
		for (const x of [-1.75, 1.75])
			side.block(beam, x, eave / 2, 0, 0.15, eave, 0.17);
		lattice(k, (s * w) / 3, 1.69, front + 0.015, w * 0.205, 1.13);
		for (const x of [w / 2 - 0.08, w / 6]) {
			column(k, s * x, 2.16, 0.23, eave - 0.23, 0.17, wood);
			k.block(beam, s * x, eave / 2, front, 0.16, eave, 0.16);
		}
	}
	k.block(wood, 0, eave - 0.23, 2.16, w + 0.39, 0.21, 0.23);
	doors(k.local(0, 0.23, front + 0.06), 1.65, 2.11);
	roof(k, w + 1.02, 5.67, eave, 1.35 + 0.11 * style, w - 2.45);
	if (style === 1) logs(k.local(-2, 0.23, 1.99), 4);
	else basket(k.local(2.3, 0.23, 1.89), 0.29, true);
	k.prop("jar", [style === 1 ? 2 : -2.29, 0.23, 1.91]);
}

function building(lot: Lot, key: string, put: (k: Kit) => void): Placement {
	const [x, z, turn] = lot;
	return {
		x,
		z,
		turn,
		key,
		build() {
			const k = new Kit();
			put(k);
			return k.part;
		},
	};
}
export function cottage(lot: Lot, style: number) {
	return building(lot, "home/" + style, (k) => home(k, style));
}
/** 手前の家の高さで川底と人を比べる。開封の店と塀のある通りはその奥。 */
export function riverside(lot: Lot, i: number) {
	const row = Math.floor(i / 3),
		col = i % 3;
	if (row === 0 || (col === 0 && row % 2 === 0))
		return cottage(lot, (row + col) % 3);
	if (col === 1 || row % 3 === 0) {
		const style = (row + 2 * col) % 6;
		return building(lot, "lane/" + style, (k) =>
			lane(k.local(0, 0, 3.9), 7.8, style),
		);
	}
	const style = (Math.floor(row / 2) + col / 2) % 2 === 0 ? 0 : 3;
	return building(lot, "shop/" + style, (k) =>
		shop(k.local(0, 0, 3), 7.4, style, false),
	);
}
