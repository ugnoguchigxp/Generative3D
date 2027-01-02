/** What a castle's small things are made with: turned, sawn, bent and carved, each painted as it is made. */
import {
	block,
	type Flat,
	line,
	plate,
	post,
	rounds,
	solid,
	spun,
	swept,
	type Thick,
	type V,
} from "../../src/algorithms/solid";
import { type Clay, clay } from "../fountains/clay";
import type { Plain } from "../megacity/glb";

export const IRON = 0x3b3a39;
export const OAK = 0x6d5842;
export const GOLD = 0xb3955a;
export const STONE = 0xa89f8c;

/** `dyed`: takes the castle's own colour (0 to 1); `glow`: burns by night. */
type Paint = { dyed?: number; glow?: number };
const linear = (v: number) =>
	v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

export function work(far: boolean) {
	const item: Plain = { ...solid(), look: [], color: [] };
	const paint = (
		hex: number,
		draw: () => void,
		{ dyed = 0, glow = 0 }: Paint = {},
	) => {
		const first = item.position.length;
		draw();
		const tint = [16, 8, 0].map((n) =>
			Math.round(255 * linear(((hex >> n) & 255) / 255)),
		);
		for (let i = first; i < item.position.length; i += 3) {
			item.color.push(...tint, Math.round(dyed * 255));
			item.look.push(Math.round(glow * 15), 255, 0, 0);
		}
	};
	return {
		far,
		/** What `draw` makes, moved and turned as a whole. */
		moved: (to: (p: V) => V, draw: () => void) => {
			const first = item.position.length;
			draw();
			const still = to([0, 0, 0]);
			for (let i = first; i < item.position.length; i += 3) {
				const own = (list: number[]) =>
					to([list[i]!, list[i + 1]!, list[i + 2]!]);
				const look = own(item.normal).map((v, k) => v - still[k]!);
				item.position.splice(i, 3, ...own(item.position));
				item.normal.splice(i, 3, ...look);
			}
		},
		item,
		bar: (
			hex: number,
			a: V,
			b: V,
			thick: number,
			end = thick,
			sides = far ? 4 : 7,
		) => paint(hex, () => post(item, a, b, [thick, end], { sides, bevel: 0 })),
		beam: (hex: number, a: V, b: V, bevel = far ? 0 : 0.012) =>
			paint(hex, () => block(item, a, b, bevel)),
		round: (
			hex: number,
			points: [number, number][],
			at: V = [0, 0, 0],
			sides = far ? 8 : 20,
			how?: Paint,
		) =>
			paint(
				hex,
				() => {
					const first = item.position.length;
					spun(item, rounds(points), sides);
					for (let i = first; i < item.position.length; i++)
						item.position[i]! += at[i % 3]!;
				},
				how,
			),
		cut: (
			hex: number,
			outline: readonly Flat[],
			from: number,
			to: number,
			how?: Paint,
		) => paint(hex, () => plate(item, outline, "z", [from, to]), how),
		along: (
			hex: number,
			points: V[],
			wide: Thick,
			thick: Thick = wide,
			how?: Paint,
		) =>
			paint(
				hex,
				() =>
					swept(item, line(points), [wide, thick], {
						rows: far ? 5 : 14,
						sides: far ? 4 : 7,
					}),
				how,
			),
		/** What was carved: rounder than what is turned or sawn. */
		carved: (hex: number, make: (c: Clay) => void) =>
			paint(hex, () => {
				const c = clay();
				make(c);
				const g = c.shape();
				const first = item.position.length / 3;
				item.position.push(...g.getAttribute("position").array);
				item.normal.push(...g.getAttribute("normal").array);
				item.index.push(...[...g.getIndex()!.array].map((i) => i + first));
			}),
	};
}
export type Work = ReturnType<typeof work>;
