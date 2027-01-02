import { expect, test } from "bun:test";
import { type Asked, settled, short } from "../src/people/asked";
import { worlds } from "../src/people/costumes";
import { hemDials, shodDials } from "../src/people/dials";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { model } from "./people.fixture";

const { dress } = dresser(model);
const north = {
	top: "norseTunic",
	over: "none",
	bottom: "norseTrousers",
	shoes: "turnshoes",
	shoulders: "none",
	slung: "none",
	waist: "none",
	belt: "knife",
	wraps: "wound",
};
type Wear = NonNullable<Asked["wear"]>;
const worn = (wear: Wear = {}, more: Asked = {}) => {
	const one = dress(
		settled({
			seed: 7,
			sex: 1,
			age: 30,
			body: {},
			...more,
			wear: { ...north, ...wear },
		}),
	);
	const heights = (name: string) => {
		const at = one.pieces.find((it) => it.name === name)?.at ?? [];
		return Array.from({ length: at.length / 3 }, (_, v) => at[v * 3 + 1]!);
	};
	return {
		...one,
		low: (name: string) => Math.min(...heights(name)),
		high: (name: string) => heights(name).reduce((a, b) => Math.max(a, b), -9),
	};
};

test("the sole of a turned shoe is flat from heel to toe, that of a boot is not", () => {
	/** How much the lowest points along the foot differ in height, but for the toes that turn up. */
	const uneven = (shoes: string) => {
		const { pieces } = worn({ shoes, wraps: "none" });
		const { at } = pieces.find((it) => it.name === "shoes")!;
		const low = new Map<number, number>();
		for (let v = 0; v < at.length; v += 3) {
			const slab = Math.round(at[v + 2]! / 0.025);
			low.set(slab, Math.min(low.get(slab) ?? 9, at[v + 1]!));
		}
		const along = [...low].sort((a, b) => a[0] - b[0]).slice(1, -4);
		const ys = along.map(([, y]) => y);
		return Math.max(...ys) - Math.min(...ys);
	};
	expect(uneven("turnshoes")).toBeLessThan(0.006);
	expect(uneven("ankleBoots")).toBeGreaterThan(0.01);
});

test("each measure does what its name says", () => {
	const tops = (wear: Wear) => worn(wear).low("norseTunic");
	expect(tops({ hemLong: 1 })).toBeLessThan(tops({ hemLong: -1 }) - 0.2);
	const wide = (hemWide: number) => {
		const { at } = worn({ hemWide }).pieces.find(
			({ name }) => name === "norseTunic",
		)!;
		const low = tops({ hemWide });
		return Math.max(
			...Array.from({ length: at.length / 3 }, (_, v) =>
				at[v * 3 + 1]! < low + 0.02 ? Math.abs(at[v * 3]!) : 0,
			),
		);
	};
	expect(wide(1)).toBeGreaterThan(wide(-1) + 0.06);
	const shoes = (shoeHigh: number) => worn({ shoeHigh }).high("shoes");
	expect(shoes(1)).toBeGreaterThan(shoes(0) + 0.08);
	const wraps = (wrapsHigh: number) => worn({ wrapsHigh }).high("wraps");
	expect(wraps(1)).toBeGreaterThan(wraps(0) + 0.1);
	expect(worn({ wraps: "none" }).pieces.map((it) => it.name)).not.toContain(
		"wraps",
	);
});

test("at both ends of every measure all of it is there, and holds to the bones", () => {
	const ends = [...hemDials, ...shodDials].flatMap(([name, , low, high]) => [
		{ [name]: low },
		{ [name]: high },
	]);
	const all: [Wear, Asked][] = [
		...ends.map((wear): [Wear, Asked] => [wear, {}]),
		[{ shoeTie: "none" }, { body: { weight: 3 } }],
		[{ shoeTie: "thong", shoeHigh: 0 }, { body: { weight: -3 } }],
		[{ shoulders: "pinnedCloak", belt: "none" }, { body: { height: 2 } }],
		[{ top: "strapDress", bottom: "none", hemWide: 1 }, { sex: -1 }],
		[
			{ top: "strapDress", bottom: "none", hemLong: -1 },
			{ sex: -1, age: 70 },
		],
	];
	for (const [wear, more] of all)
		for (const piece of worn(wear, more).pieces) {
			const told = [JSON.stringify(wear), piece.name];
			expect([...told, piece.at.every(Number.isFinite)]).toEqual([
				...told,
				true,
			]);
			expect([...told, piece.normal.every(Number.isFinite)]).toEqual([
				...told,
				true,
			]);
			for (let v = 0; v < piece.at.length / 3; v++)
				if (piece.hold.slice(v * 4, v * 4 + 4).reduce((a, b) => a + b) !== 255)
					throw new Error(`${told}: corner ${v} is not held whole`);
		}
});

test("who was dressed before changes nobody: each width has weights of its own", () => {
	const wide = settled({
		seed: 7,
		sex: 1,
		age: 30,
		wear: { ...north, hemWide: 1 },
	});
	// (Others have been dressed by the first one already, a narrow one last.)
	worn({ hemWide: -1 });
	const [after, alone] = [dress(wide), dresser(model).dress(wide)];
	expect(after.pieces.map((it) => [it.name, it.of, it.hold])).toEqual(
		alone.pieces.map((it) => [it.name, it.of, it.hold]),
	);
});

test("legs are cut short for bands only where there are bands", () => {
	const legs = "norseTrousers";
	const whole = worn({ wraps: "none" }).low(legs);
	for (const shoes of ["none", "tallBoots"]) {
		const one = worn({ shoes, wrapsHigh: 0 });
		expect(one.pieces.map((it) => it.name)).not.toContain("wraps");
		expect(one.low(legs)).toBe(worn({ shoes, wraps: "none" }).low(legs));
	}
	expect(worn().low(legs)).toBeGreaterThan(whole + 0.1);
	// A bare shin goes on within them, and what trousers cover is left out.
	const shin = (bottom: string) => {
		const { bare, made, low, high } = worn({ bottom });
		const [from, to] = [low("wraps"), high("wraps")];
		return Array.from(bare, (v) => made.at[v * 3 + 1]!).filter(
			(y) => y > from + 0.1 && y < to,
		).length;
	};
	expect(shin("shorts")).toBeGreaterThan(0);
	expect(shin(legs)).toBe(0);
});

test("without a belt there is none, whatever is worn below", () => {
	const corners = (belt: string, bottom: string) =>
		worn({ belt, bottom }).pieces.find(({ name }) => name === "norseTunic")!.at
			.length;
	const belt =
		corners("knife", "norseTrousers") - corners("none", "norseTrousers");
	expect(belt).toBeGreaterThan(1000);
	// (What it draws together below is let out: a few corners less.)
	for (const bottom of ["overalls", "hakama"])
		expect(
			Math.abs(corners("knife", bottom) - corners("none", bottom)),
		).toBeLessThan(belt / 10);
});

test("what is asked for is understood, and written short it is the same person", () => {
	const asked = {
		seed: 3,
		costume: "norse.farmer",
		sex: 1,
		wear: { hemLong: 0.4, shoeHigh: 0.2, shoeTie: "thong", wraps: "wound" },
	};
	const one = settled(understood(asked) as Asked);
	expect(one.wear).toMatchObject(asked.wear);
	expect(settled(short(one))).toEqual(one);
});

test("only northern dress, historical Japanese dress and catchers use shin wraps unasked", () => {
	const seen = new Set<string>();
	for (const world of worlds)
		for (const role of world.roles)
			for (const seed of [11, 48, 85, 122]) {
				const costume = `${world.name}.${role.name}`;
				if (settled({ seed, costume }).wear.wraps !== "none")
					seen.add(world.name);
			}
	expect(seen).toEqual(
		new Set(["norse", "sport", "japanPeriods", "jidaigeki", "asgard"]),
	);
});
