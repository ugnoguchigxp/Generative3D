import * as T from "three";
import { frontier } from "../../../src/algorithms/frontier";
import { frame } from "../../../src/algorithms/house/pieces";
import { signOn } from "../../../src/stages/grounds/signs";
import { box, mesh } from "./shapes";

// Keep the seats and desk surfaces as the blocking for an outdoor hearing.
// Facades start beyond the benches. Their porches project towards the square.
export function town(body: T.Group, front: T.Group) {
	const square = new T.Group();
	square.name = "frontier-square";
	body.traverse((o) => {
		if (
			["laptop", "bench-monitor", "pen-display", "microphone"].includes(o.name)
		)
			o.visible = false;
	});
	body.add(square);
	const ground = box(square, [0, -0.06, 0], [110, 0.1, 110], 0xc89157);
	ground.castShadow = false;
	const plots = [
		["saloon", -4.3, -9, 0],
		["sheriff", 4.3, -9, 0],
		["hotel", 9.4, -3.2, -1],
		["store", 9.4, 5.4, -1],
		["store", -9.4, -3.2, 1],
		["saloon", -9.4, 5.4, 1],
		["sheriff", -4.3, 10, 2],
		["hotel", 4.3, 10, 2],
	] as const;
	for (const [i, [trade, x, z, side]] of plots.entries()) {
		const tall = trade === "saloon" || trade === "hotel";
		const house = frontier(
			{
				wide: 8.3,
				deep: 8,
				floors: tall ? 2 : 1,
				left: true,
				right: true,
				front: {
					trade,
					shape: tall ? "stepped" : "flat",
					porch: tall ? "gallery" : "shed",
					walk: 2.15,
					worn: 0.35,
				},
			},
			201 + i,
		);
		for (const sign of house.signs)
			signOn(house.shape, frame([0, 0, 0]), sign, 41 + i);
		const facade = mesh(house.shape);
		facade.rotation.y = (side * Math.PI) / 2;
		facade.position.set(x, 0, z);
		facade.name = trade;
		(side === 2 ? front : square).add(facade);
	}
}
