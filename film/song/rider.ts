/** 旅の馬。人は、馬の背の高さにすわらせる。 */
import { Group } from "three";
import { createHorse } from "../../src/algorithms/horse";
import { horseAt, paced } from "../../src/algorithms/horse/motion";
import { drawHorse } from "../../src/props/horse/drawn";

export function mount() {
	const horse = createHorse(
		{
			breed: "przewalski",
			coat: "bay",
			tack: "saddle",
			mane: "standing",
		} as never,
		11,
	);
	const drawn = drawHorse(horse);
	const high = horse.measures.high;
	const root = new Group();
	root.add(drawn.object);
	return {
		root,
		high,
		/** 背の、すわる所の高さ。 */
		saddle: high * 0.985,
		/** `total` メートルを歩く間の、`second` 秒の姿勢と進んだ長さ。 */
		walk(second: number, total: number) {
			const way = paced("walk", total, high, 1);
			const gone = way.gone(Math.max(0, Math.min(second, way.seconds)));
			const going = second > 0 && second < way.seconds;
			drawn.pose(
				horseAt(horse, {
					second,
					seed: 3,
					acts: [],
					...(going && {
						going: {
							gait: "walk",
							gone,
							total,
							way: () => ({ x: 0, z: 0, yaw: 0 }),
						},
					}),
				} as never),
			);
			return gone;
		},
		dispose: () => drawn.dispose(),
	};
}
