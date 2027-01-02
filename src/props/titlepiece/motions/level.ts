/** Water behind the letters: less and less of it, and it sways from one side to the other. */
import { BufferAttribute, type Mesh } from "three";
import { clamp, smooth, type V } from "../../../algorithms/vector";
import { box, CREAM, type Moves, stock, towards } from "../kit";
import { celled } from "../../cel";
import { grounds } from "../plan";

const COLUMNS = 72;

export const level: Moves = ({ on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const water = towards(colour, [0.4, 0.56, 0.58], 0.78);
	const edge = (x: number) =>
		on === "round" ? Math.sqrt(Math.max(0, wide * wide - x * x)) : high;
	/** What is below a line and within the ground; `thick`: only so much of it, under that line. */
	const sheet = (z: number, tint: V, thick = Infinity) => {
		const many = COLUMNS + 1;
		const position = new Float32Array(many * 6);
		const normal = new Float32Array(many * 6).map((_, i) =>
			i % 3 === 2 ? 1 : 0,
		);
		const index = new Uint32Array(
			Array.from({ length: COLUMNS }, (_, i) => [
				2 * i,
				2 * i + 2,
				2 * i + 1,
				2 * i + 1,
				2 * i + 2,
				2 * i + 3,
			]).flat(),
		);
		const drawn = celled([
			[
				{
					position,
					normal,
					index,
					extra: { much: { size: 1, data: new Float32Array(many * 2) } },
				},
				{ from: tint, to: tint, shade: [0.88, 0.88, 0.9], thin: true },
			],
		]);
		const mesh = drawn.object.children[0] as Mesh;
		mesh.frustumCulled = false;
		mesh.castShadow = false;
		const at = mesh.geometry.getAttribute("position") as BufferAttribute;
		own.objects.push(drawn.object);
		return {
			drawn,
			fill(up: (x: number) => number) {
				for (let i = 0; i <= COLUMNS; i++) {
					const x = ((i / COLUMNS) * 2 - 1) * wide * 0.998;
					const most = edge(x) - 0.002;
					const top = clamp(up(x), -most, most);
					at.setXYZ(2 * i, x, Math.max(-most, top - thick), z);
					at.setXYZ(2 * i + 1, x, top, z);
				}
				at.needsUpdate = true;
			},
		};
	};
	const sheets = [
		{ ...sheet(0.004, towards(water, colour, 0.35)), later: 0.9, off: 0.03 },
		{ ...sheet(0.008, water), later: 0, off: 0 },
		{ ...sheet(0.011, towards(water, CREAM, 0.55), 0.016), later: 0, off: 0 },
	];
	/** How far down it may go before there is too little for two. */
	const marks = [0.5, 0.25, 0, -0.25].map((y) => [
		box([-0.05, y - 0.006], [0.05, y + 0.006]),
	]);
	const scale = own.made([
		{
			of: marks,
			z: [0.012, 0.018],
			colour: towards(water, CREAM, 0.6),
			quiet: true,
		},
	]);
	scale.position.set(wide * 0.78, 0, 0);
	return {
		...own,
		set(second) {
			const left = high * (0.86 - 1.02 * smooth(0, 2.3, second));
			const sways = 0.2 * Math.exp(-second * 0.42);
			for (const { fill, later, off } of sheets)
				fill(
					(x) =>
						left +
						off +
						sways * (x / wide) * Math.sin(second * 3.6 - later) +
						0.016 * Math.sin(x * 9 + second * 5 - later * 2),
				);
		},
		dispose() {
			own.dispose();
			for (const { drawn } of sheets) drawn.dispose();
		},
	};
};
