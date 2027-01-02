/** The moving rig of boat({kind:"sail",rig:"longship"}). Metres in the local
 * frame of the keel. A single clock drives the hands, blade and wake. */
import { Vector3 } from "three";
import { arm, laid } from "../src/acting/arms";
import { about, X, Y } from "../src/acting/turns";
import { norse } from "../src/algorithms/boat/norse";
import type { crowd } from "./crowd";

const tau = 2 * Math.PI;
export function longship(hullScale = 1, beamScale = 1) {
	const p = norse("longship", hullScale, beamScale, 0);
	const places = p.banks.flatMap((t, index) =>
		[-1, 1].map((side) => {
			const { pivot, seat } = p.rowingPlace(t, side);
			const pin = new Vector3(...pivot);
			// A tiny delay from one pair to the next. Port and starboard pull together.
			const lag = 0.003 * index + 0.008 * Math.sin(index * 4.71);
			const span = Math.abs(pin.x - seat[0]) * 1.08;
			const height = seat[1] - p.floor;
			function stroke(phase: number) {
				const reach = Math.cos(tau * phase);
				const wet = Math.tanh(3.6 * Math.sin(tau * phase));
				const tip = p.draught + 0.044 - 0.31 * wet;
				const y = (tip - pin.y) / 3.26;
				const z = 0.41 * reach;
				const direction = new Vector3(
					side * Math.sqrt(1 - y * y - z * z),
					y,
					z,
				);
				const point = (distance: number) =>
					pin.clone().addScaledVector(direction, distance);
				const hand = (which: "left" | "right") =>
					point(-span - (which === "left" ? side : -side) * 0.119);
				return {
					reach,
					direction,
					wet,
					feather: wet < 0 ? -side * 1.26 * wet : 0,
					blade: point(3.02),
					hand,
				};
			}
			return { pin, seat, height, span, lag, stroke };
		}),
	);
	function animate(group: Awaited<ReturnType<typeof crowd>>) {
		const loops = places.map(({ seat, height, stroke }) =>
			group.cycle(
				1,
				32,
				() => ({
					at: [0, 0.31],
					yaw: 0,
					sits: {
						kind: "chair",
						on: "thwart",
						high: height,
						back: 0.31,
						how: 1,
						drawn: 0,
						draws: 0,
					},
				}),
				{},
				(built, { root, bones }, phase) => {
					const { hand, reach, direction } = stroke(phase);
					// The hips and feet stay planted. Bend through the lumbar spine and
					// keep the head looking aft as the blade comes out of the water.
					bones.face("spine_1", about(X, 3 + reach * 23));
					bones.face("spine_2", about(X, 4 + reach * 23));
					bones.face("spine_3", about(X, 5 + reach * 22));
					bones.face("neck", about(X, 6 + reach * 8));
					bones.face(
						"head",
						about(X, 6 + reach * 5).multiply(
							about(Y, Math.sin(seat[2] * 3) * 6),
						),
					);
					const back = root.clone().invert();
					const shaft = new Vector3(-direction.x, direction.y, -direction.z);
					const along = new Vector3()
						.crossVectors(shaft, Y)
						.multiplyScalar(Math.sign(shaft.x))
						.normalize();
					const into = new Vector3()
						.crossVectors(shaft, along)
						.multiplyScalar(Math.sign(shaft.x))
						.normalize();
					for (const side of ["left", "right"] as const) {
						// The rower faces -Z. Put the underside of the palm on the upper edge.
						const grip = hand(side);
						const palm = new Vector3(
							seat[0] - grip.x,
							grip.y - p.floor,
							seat[2] - grip.z,
						)
							.addScaledVector(into, -0.019)
							.applyMatrix4(back);
						laid(
							bones,
							arm(
								bones,
								built,
								side,
								{ palm, into, along, about: 0.055 },
								{
									aside: 34,
									curl: 0.86,
									along,
									firm: 1,
									protract: 4 + reach * 5,
								},
							).turns,
							1,
						);
					}
				},
			),
		);
		return (beat: number) =>
			places.map(({ seat, lag, stroke }, i) => {
				const phase = beat - lag;
				loops[i]!(i, [seat[0], p.floor, seat[2]], Math.PI, phase);
				return stroke(phase);
			});
	}
	return { places, animate, draught: p.draught, plan: p };
}
