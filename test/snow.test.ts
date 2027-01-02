import { expect, test } from "bun:test";
import { openSky, snowOn } from "../src/algorithms/snow";

/** A floor of 6 by 6 m in squares of half a metre, and over its middle a roof of 2 by 2 m, 2 m up. */
function roofed() {
	const position: number[] = [];
	const index: number[] = [];
	const level = (half: number, y: number, each: number) => {
		for (let x = -half; x < half; x += each)
			for (let z = -half; z < half; z += each) {
				const first = position.length / 3;
				position.push(x, y, z, x, y, z + each);
				position.push(x + each, y, z + each, x + each, y, z);
				index.push(first, first + 1, first + 2, first, first + 2, first + 3);
			}
	};
	level(3, 0, 0.5);
	level(1, 2, 2);
	return { position, index };
}
test("under a roof there is no snow where that is asked for, and on it and beside it there is", () => {
	const shape = roofed();
	const lies = (kept?: ReturnType<typeof openSky>) => {
		const { position, extra } = snowOn({ shape, deep: 0.1, kept }, 3);
		const lift = extra.lift!.data;
		return (at: (x: number, y: number, z: number) => boolean) => {
			let most = 0;
			for (let i = 0; i < position.length; i += 3)
				if (at(position[i]!, position[i + 1]!, position[i + 2]!))
					most = Math.max(most, lift[i + 1]!);
			return most;
		};
	};
	const under = (x: number, y: number, z: number) =>
		y < 0.01 && Math.hypot(x, z) < 0.6;
	const beside = (x: number, y: number) => y < 0.01 && x > 1.9;
	const upon = (_: number, y: number) => y > 1.9;
	const open = lies(openSky(shape));
	expect(lies()(under)).toBeGreaterThan(0.03);
	expect(open(under)).toBe(0);
	expect(open(beside)).toBeGreaterThan(0.03);
	expect(open(upon)).toBeGreaterThan(0.03);
	// (The size of its squares is only for how fast it goes.)
	for (const size of [0.3, 1, 5])
		expect(openSky(shape, size)(0.2, 0, 0.3)).toBe(0);
	expect(() => openSky(shape, 0)).toThrow(RangeError);
});
