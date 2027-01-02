/** A ring with a cross in it where each letter will be: so one marks a word that nobody can read yet. */
import { smooth } from "../../../algorithms/vector";
import { randomOf } from "../../../algorithms/random";
import { box, hoop, type Moves, signsIn, sized, stock, towards } from "../kit";
import { grounds } from "../plan";

const RED = [0.66, 0.33, 0.27] as const;

export const marks: Moves = ({ laid, on, colour, face, front }) => {
	const own = stock();
	const chance = randomOf(1771, 3);
	const drawn = (r: number) => [
		hoop(r, r * 0.2),
		[box([-r * 0.85, -r * 0.09], [r * 0.85, r * 0.09])],
		[box([-r * 0.09, -r * 0.85], [r * 0.09, r * 0.85])],
	];
	const signs = signsIn(laid).map(({ x, y, when }, i) => {
		const it = own.made([
			{ of: drawn(laid.high * 0.36), z: [face, face + 0.03], colour: RED },
		]);
		it.position.set(x, y, 0);
		return { it, when, comes: 0.02 * i };
	});
	const { wide, high } = grounds[on];
	/** Others that stay, on the ground behind: there were many. */
	const left = Array.from({ length: 15 }, (_, i) => {
		const [a, far] = [i * 2.39996, Math.sqrt((i + 0.7) / 15) * 0.86];
		const it = own.made([
			{
				of: drawn(0.05 + 0.05 * chance()),
				z: [0, 0.008],
				colour: towards(colour, RED, 0.36),
				quiet: true,
			},
		]);
		it.position.set(Math.cos(a) * far * wide, Math.sin(a) * far * high, 0);
		it.rotation.z = chance() - 0.5;
		return it;
	});
	return {
		...own,
		set(second) {
			for (const [i, it] of left.entries())
				sized(it, 0.4 + 0.6 * smooth(i * 0.05, 0.4 + i * 0.05, second));
			for (const { it, when, comes } of signs) {
				const goes = smooth(when - 0.04, when + 0.3, second);
				const much = smooth(comes - 0.1, comes + 0.12, second);
				// (It turns away about its own upright, as the letter comes.)
				sized(it, much * (1 - goes), much);
				it.position.z = goes * (front + 0.1);
				it.rotation.z = goes * 0.8;
			}
		},
	};
};
