/** What places are known by, put together of shapes that there are, and where it hangs or stands (../src/props/gathered-sets.ts). */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import { measured } from "../scripts/things/piece-sizes";
import * as sets from "../src/props/gathered-sets";
import sizes from "../src/props/piece-sizes.json" with { type: "json" };
import { boxOf } from "../src/props/pieces";
import type { WorkSet } from "../src/play/set";
import { setFor } from "../src/stages/rooms/set/plan";
import { piecesOf } from "../scripts/write/finding";

const all = Object.entries(sets);
const { props } = registered;
/** All that one may ask to have of each. */
const kindsOf = (values: object) =>
	["kind", "holds"].flatMap((name) => {
		const value = (values as Record<string, { of?: readonly string[] }>)[name];
		return value?.of?.map((it) => ({ [name]: it })) ?? [];
	});

test("the sizes of the shapes are those of their files", async () => {
	expect(await measured(Object.keys(sizes))).toEqual(
		sizes as unknown as Awaited<ReturnType<typeof measured>>,
	);
});

test("each is the same whenever it is asked for, and no piece of it is out of it or under the floor", () => {
	for (const [name, make] of all)
		for (const asked of [{}, ...kindsOf(make.values)]) {
			const pieces = make.pieces!(asked);
			expect(JSON.stringify(make.pieces!(asked))).toBe(JSON.stringify(pieces));
			const [wide, high, deep] = make(asked).size;
			for (const piece of pieces) {
				const [low, top] = boxOf(piece);
				const of = `${name} ${JSON.stringify(asked)}`;
				expect(low[1], of).toBeGreaterThan(-0.01);
				expect(top[1], of).toBeLessThan(high + 0.01);
				expect(Math.max(-low[0], top[0]), of).toBeLessThan(wide + 0.01);
				expect(Math.max(-low[2], top[2]), of).toBeLessThan(deep + 0.01);
			}
		}
});

test("what is on a shelf stands side by side on its boards", () => {
	for (const asked of kindsOf(sets.shelves.values)) {
		const [, ...on] = sets.shelves.pieces!({ ...asked, many: 1 });
		if (asked.holds !== "nothing") expect(on.length).toBeGreaterThan(9);
		const boxes = on.map(boxOf);
		for (const [i, [low, top]] of boxes.entries())
			for (const [from, to] of boxes.slice(i + 1))
				expect(
					[0, 1, 2].every(
						(k) => low[k]! < to[k]! - 0.004 && from[k]! < top[k]! - 0.004,
					),
				).toBe(false);
	}
});

const values = { style: "western" };
const laid = (
	things: WorkSet["things"],
	asked: Record<string, unknown> = values,
) =>
	setFor(
		asked,
		{ laid: 2, things, spots: [{ id: "one", at: { in: "front" } }] },
		props,
	);

test("what hangs is on a wall, as high as it is to be, and not where the windows and the door are", () => {
	const plan = laid([
		{ id: "shelf", prop: "shelves", at: { in: "back-left" } },
		{
			id: "clock",
			prop: "wallthing",
			values: { kind: "clock" },
			at: { of: "shelf", side: "back" },
		},
		{
			id: "sign",
			prop: "hanging",
			values: { kind: "poster" },
			at: { in: "left" },
		},
		{ id: "curtain", prop: "curtain", at: { in: "middle" } },
	]);
	const { shelf, clock, sign, curtain } = plan.fixtures!;
	expect(clock!.at[0]).toBeCloseTo(shelf!.at[0], 1);
	expect(clock!.high).toBeGreaterThan(1.5);
	expect(Math.cos(sign!.yaw - clock!.yaw)).toBeCloseTo(0);
	expect(sign!.high).toBeCloseTo(1.36);
	expect(curtain!.at[1]).toBeLessThan(shelf!.at[1]);
	expect(plan.seats ?? {}).toEqual({});
});

test("there is as much room on the floor with things on the walls as without", () => {
	const table = { id: "table", prop: "table", at: { in: "middle" } } as const;
	const bare = laid([table]);
	const hung = laid([
		table,
		{ id: "clock", prop: "wallthing", at: { in: "back" } },
	]);
	expect(hung.fixtures!.table).toEqual(bare.fixtures!.table!);
	expect(hung.marks.one).toEqual(bare.marks.one!);
});

test("what finds no room on its wall goes to another, and is not left out without a word", () => {
	const many = Array.from({ length: 6 }, (_, i) => ({
		id: `cloth-${i}`,
		prop: "hanging",
		values: { kind: "strips", wide: 2 },
		at: { in: "back" } as const,
	}));
	const turns = new Set(
		Object.values(laid(many).fixtures ?? {}).map(({ yaw }) => yaw),
	);
	expect(turns.size).toBeGreaterThan(1);
});

test("a phrase is looked for by what it is made of, and first by what the thing is", () => {
	expect(piecesOf("ほかの屋台")[0]).toBe("屋台");
	expect(piecesOf("壁の時計")).toEqual(["時計"]);
	expect(piecesOf("工具の並んだ棚")).toEqual(["並んだ棚", "棚", "工具"]);
	expect(piecesOf("男湯と女湯ののれん")).toContain("のれん");
	expect(piecesOf("のれん")).toEqual([]);
});
