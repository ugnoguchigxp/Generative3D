import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	fourth,
	mirrored,
	playedTo,
	second,
} from "../src/props/gogame/records";
import { gogame } from "../src/props/gogame/plan";
import { discs, games, turnedBy } from "../src/props/modelled/games";
import { playedAt } from "../src/props/modelled/playing";
import { EACH, foldOf } from "../src/props/screens/fold";
import { periodicElements } from "../src/props/screens/periodic-table";
import { asksOf, HIGH, type ScreenName, WIDE } from "../src/props/screens/plan";
import type { Choice } from "../src/algorithms/values";
import { registered } from "../scripts/play/registered";
import { valueOf, wordOf } from "../scripts/play/japanese";
import { screensDrawn } from "../src/props/screens";
import { createGogame } from "../src/props/gogame";
import { Color, InstancedMesh, type Mesh, ShaderMaterial } from "three";
import { baseColors } from "../src/parts/dna/three";

/** A place as the records have it: its column from the left and its row from above, from a on. */
const place = (letters: string) =>
	(letters.charCodeAt(1) - 97) * 19 + letters.charCodeAt(0) - 97;

test("the two games of Seoul are as they were recorded, up to the moves that are told of", () => {
	expect([second.length, fourth.length]).toEqual([211, 180]);
	// Black's thirty-seventh, and White's seventy-eighth.
	expect([second[36], fourth[77]]).toEqual([place("oj"), place("ki")]);
	const lying = (game: readonly number[], many: number) =>
		playedTo(game, many).filter(Boolean).length;
	expect([lying(second, 36), lying(fourth, 77)]).toEqual([36, 77]);
	for (const game of [second, fourth])
		for (const way of [0, 5]) {
			const all = mirrored(game, way);
			// (Nobody puts a stone where one lies already.)
			for (const [i, at] of all.entries()) expect(playedTo(all, i)[at]).toBe(0);
		}
});

const FILES = "abcdefgh";
type Square = readonly [file: number, rank: number];
const square = (it: string): Square => [FILES.indexOf(it[0]!), +it[1]!];
const named = ([f, r]: Square) => `${FILES[f]}${r}`;
type Men = Record<string, string>;
/** All that a piece sees; `K`, `Q`, `R`, `B` and `N` are White's, and small ones Black's. */
function sees(men: Men, from: string): string[] {
	const kind = men[from]!.toUpperCase();
	const [f, r] = square(from);
	const leaps = [1, 2, -1, -2].flatMap((a) =>
		[1, 2, -1, -2]
			.filter((b) => Math.abs(a) !== Math.abs(b))
			.map((b) => [a, b]),
	);
	const all = [-1, 0, 1].flatMap((a) =>
		[-1, 0, 1].filter((b) => a || b).map((b) => [a, b]),
	);
	const ways =
		kind === "N"
			? leaps
			: all.filter(([a, b]) =>
					kind === "R" ? !a || !b : kind === "B" ? a && b : true,
				);
	const far = kind === "N" || kind === "K" ? 1 : 7;
	return ways.flatMap(([a, b]) => {
		const out: string[] = [];
		for (let k = 1; k <= far; k++) {
			const at: Square = [f + a! * k, r + b! * k];
			if (at[0] < 0 || at[0] > 7 || at[1] < 1 || at[1] > 8) break;
			out.push(named(at));
			if (men[named(at)]) break;
		}
		return out;
	});
}
const seenBy = (men: Men, white: boolean) =>
	new Set(
		Object.keys(men)
			.filter((at) => men[at]! < "a" === white)
			.flatMap((at) => sees(men, at)),
	);

test("with the queen given away the end of the game is a draw: the king must take her, and then Black can go nowhere", () => {
	const men: Men = { h8: "k", h5: "q", g7: "R", f5: "N", b2: "B", c1: "K" };
	expect(seenBy(men, true).has("h8")).toBe(false);
	expect(sees(men, "h5")).toContain("d1");
	// The queen stands beside the king, nobody covers her, and he can go nowhere else that is not seen by her.
	const given: Men = { ...men, d1: "q" };
	delete given.h5;
	expect(sees(given, "d1")).toContain("c1");
	const blacks = seenBy(
		Object.fromEntries(Object.entries(given).filter(([at]) => at !== "c1")),
		false,
	);
	expect(
		sees(given, "c1").filter(
			(at) => !blacks.has(at) && !"KRBN".includes(given[at] ?? "-"),
		),
	).toEqual(["d1"]);
	// (Nobody else can take her, or stand between the two.)
	for (const at of ["g7", "b2", "f5"])
		expect(sees(given, at)).not.toContain("d1");
	// He has taken her: Black is to move, is not in check, and can go nowhere.
	const taken: Men = { ...given, d1: "K" };
	delete taken.c1;
	const alone = Object.fromEntries(
		Object.entries(taken).filter(([at]) => at !== "h8"),
	);
	expect(seenBy(taken, true).has("h8")).toBe(false);
	expect(sees(taken, "h8").sort()).toEqual(["g7", "g8", "h7"]);
	for (const at of ["g8", "g7", "h7"])
		expect(seenBy(alone, true).has(at)).toBe(true);
});

test("the pieces go to the squares that this needs, and what is taken lies off the board", () => {
	const { presses, gives, takes, shut } = games.chessgame.plays;
	const squares = (it: readonly number[]) =>
		[it[0]!, it[2]!].map((far) => Math.round(far / 0.05));
	// (Files go to the left, ranks to whoever looks: e3 to f5, and h5 to d1.)
	expect(squares(playedAt(presses["white-knight-0"]!, 9).to)).toEqual([-1, 2]);
	expect(squares(playedAt(gives["black-queen-0"]!, 9).to)).toEqual([4, -4]);
	const off = playedAt(takes["black-queen-0"]!, 9).to;
	expect(playedAt(shut["black-queen-0"]!, 0).to).toEqual(off);
	// (She stood on h5: 0.175 to the left of the middle; the board is 0.436 wide.)
	expect(-0.175 + off[0]).toBeLessThan(-0.24);
	const reds = [0, 1, 2].map(
		(i) => shut[`shut-${i}`]!.keys.find(({ seen }) => seen)!.at,
	);
	expect(reds).toEqual([0.8, 2, 3.2]);
});

test("Black turns over all but three discs, by the rules, while White can nowhere put one", () => {
	const cells = discs.stands.map((it) => [...it]);
	const free = () =>
		cells.flatMap((row, y) =>
			row.flatMap((one, x) => (one === "." ? [[x, y] as const] : [])),
		);
	const turns = discs.black.map((at, i) => {
		// (Before the first of them it is Black's turn anyway.)
		if (i) expect(free().flatMap((it) => turnedBy(cells, "W", it))).toEqual([]);
		const over = turnedBy(cells, "B", at);
		for (const [x, y] of [...over, at]) cells[y]![x] = "B";
		return over.length;
	});
	expect(turns).toEqual([6, 5, 7, 5]);
	expect(cells.flat().filter((it) => it === "B")).toHaveLength(61);
	expect(free()).toEqual([]);
});

test("the red ball is met on its line to the pocket, and the two never lie in each other", () => {
	const { shot } = games.pooltable.plays;
	const at = (name: string, [x, z]: readonly [number, number], t: number) => {
		const { to } = playedAt(shot[name as keyof typeof shot]!, t);
		return [x + to[0], z + to[2]] as const;
	};
	for (let t = 0; t < 2; t += 0.02) {
		const [a, b] = at("white-0", [-0.45, 0.16], t);
		const [c, d] = at("red-0", [0.42, -0.16], t);
		expect(Math.hypot(a - c, b - d)).toBeGreaterThan(0.0579);
	}
});

test("a folded string is as large as it is told to be, and the same whenever it is asked for", () => {
	const fold = foldOf({ of: "both", many: 4, loose: [2.35, 0.8] }, 200, 3);
	const out = new Float32Array(200 * EACH);
	const wideAt = (much: number) => {
		fold.at(out, much);
		expect(out.every(Number.isFinite)).toBe(true);
		const xs = Array.from({ length: 200 }, (_, i) => out[i * EACH]!);
		return Math.max(...xs) - Math.min(...xs);
	};
	const loose = wideAt(0);
	const folded = wideAt(1);
	expect(folded).toBeLessThan(loose / 2);
	expect(wideAt(0)).toBe(loose);
	expect(wideAt(1)).toBe(folded);
});

/** All corners of what is drawn, and how often each shape is there. */
const meshesOf = (
	name: ScreenName,
	asked: Record<string, string>,
	t: number,
) => {
	const drawn = screensDrawn[name](asked);
	drawn.runs!(t);
	const all: Mesh[] = [];
	drawn.object.traverse((it) => {
		if ((it as Mesh).isMesh) all.push(it as Mesh);
	});
	return { drawn, all };
};
const instances = (all: readonly Mesh[]) =>
	all.flatMap(({ geometry }) => {
		const many = (geometry as { instanceCount?: number }).instanceCount;
		return many !== undefined && Number.isFinite(many) ? [many] : [];
	});

test("the unwound strand lines up with the wall and the changed base survives the pullback", () => {
	const wall = (does: string, t: number) => {
		const { drawn, all } = meshesOf("letterwall", { does }, t);
		const material = all
			.map((it) => it.material)
			.find((it) => it instanceof ShaderMaterial && it.uniforms.uGenome);
		if (!(material instanceof ShaderMaterial))
			throw new Error("missing genome");
		return { drawn, all, u: material.uniforms };
	};
	const { drawn, all, u } = wall("unwinds", 10);
	const balls = all.find((it) => it instanceof InstancedMesh);
	if (!(balls instanceof InstancedMesh)) throw new Error("missing strand");
	const letters = u.uGenome!.value.image.data as Uint8Array;
	const middle = 45 * 160 + 80;
	const alphabet = ["A", "C", "G", "T"] as const;
	expect(alphabet[letters[middle]!]).toBe("C");
	for (let i = 0; i < 21; i++) {
		const base = alphabet[letters[middle - 10 + i]!]!;
		const ink = new Color();
		balls.getColorAt(2 * i + 1, ink);
		expect(ink.getHexString()).toBe(baseColors[base].slice(1));
		expect(balls.instanceMatrix.array[2 * i * 16 + 12]).toBeCloseTo(
			(((i - 10) * WIDE) / 160) * u.uZoom!.value,
		);
	}
	const flat = [...balls.instanceMatrix.array];
	drawn.runs!(14);
	const close = u.uZoom!.value;
	drawn.runs!(2);
	expect([...balls.instanceMatrix.array]).not.toEqual(flat);
	drawn.runs!(10);
	expect([...balls.instanceMatrix.array]).toEqual(flat);
	drawn.dispose();
	for (const does of ["changes", "gathers", "lights", "finds"]) {
		const next = wall(does, 0);
		expect(next.u.uGenome!.value.image.data).toEqual(letters);
		if (does === "changes" || does === "gathers")
			expect(next.u.uZoom!.value).toBe(close);
		if (does === "changes") {
			next.drawn.runs!(3.9);
			expect(next.u.uTurn!.value).toBe(0);
			next.drawn.runs!(5.3);
		}
		expect(next.u.uTurn!.value).toBe(1);
		next.drawn.dispose();
	}
});

test("there are as many lines and strings as are told of", () => {
	const lines = (game: string) => {
		const { drawn, all } = meshesOf("movetree", { game }, 5);
		drawn.dispose();
		return instances(all);
	};
	expect(lines("chess")).toEqual([35 + 35 * 35]);
	expect(lines("go")).toEqual([250 + 250 * 250]);
	const { drawn, all } = meshesOf("foldwall", { does: "few-known" }, 0);
	const lit = all.flatMap(({ geometry }) => {
		const cell = geometry.getAttribute("iCell");
		return cell
			? Array.from({ length: cell.count }, (_, i) => cell.getW(i) < 0)
			: [];
	});
	drawn.dispose();
	expect(lit).toHaveLength(14_400);
	// 170,000 of 200,000,000 are known: twelve of these.
	expect(lit.filter(Boolean)).toHaveLength(
		Math.round((14_400 * 170_000) / 200_000_000),
	);
});

test("the periodic table puts every element in its own cell, with Og at the end of period 7", () => {
	expect(
		periodicElements.map(({ number }) => number).toSorted((a, b) => a - b),
	).toEqual(Array.from({ length: 118 }, (_, i) => i + 1));
	expect(
		new Set(periodicElements.map(({ row, column }) => `${row}/${column}`)).size,
	).toBe(118);
	expect(
		periodicElements.find(({ row, column }) => row === 7 && column === 18),
	).toEqual({ row: 7, column: 18, number: 118, symbol: "Og" });
});

const screens = (Object.keys(asksOf) as ScreenName[]).flatMap((name) => {
	const [word, one] = Object.entries<Choice>(asksOf[name])[0]!;
	return one.of.map((it): [ScreenName, string, string] => [name, word, it]);
});
test.each(screens)(
	"%s with %s: %s draws at any second, in any order, and stays in its frame",
	(name, word, it) => {
		const { drawn, all } = meshesOf(name, { [word]: it }, 2);
		const written = () =>
			all.map(({ geometry }) => {
				const { array } = geometry.getAttribute("position");
				const { count } = geometry.drawRange;
				const end = Number.isFinite(count) ? count * 3 : array.length;
				return Array.from(array.slice(0, end));
			});
		const before = written();
		expect(before.flat().every(Number.isFinite)).toBe(true);
		for (const t of [-Infinity, Infinity, 0, 7.3]) drawn.runs!(t);
		expect(written().flat().every(Number.isFinite)).toBe(true);
		drawn.runs!(2);
		expect(written()).toEqual(before);
		const [wide, high] = registered.props[name]!.room!({ [word]: it }).size;
		expect([wide, high]).toEqual(
			asksOf[name].as.usual === "picture" ? [WIDE, HIGH] : [1.86, 1.65],
		);
		drawn.dispose();
	},
);

test.each((gogame.values!.does as Choice).of)(
	"the game of go shows %s at any second, in any order",
	(does) => {
		const drawn = createGogame({ does });
		for (const t of [-Infinity, Infinity, 3, 0, 40]) drawn.runs!(t);
		drawn.object.traverse((it) => {
			const { geometry } = it as Mesh;
			if (!geometry) return;
			const { array } = geometry.getAttribute("position");
			expect(Array.from(array).every(Number.isFinite)).toBe(true);
		});
		drawn.dispose();
	},
);

test("a board of go without a table of its own is no higher than what stands on one", () => {
	const highOf = (values: Record<string, string>) =>
		registered.props.gogame!.room!(values).size[1];
	expect(highOf({ stands: "on-a-table" })).toBeLessThan(0.2);
	expect(highOf({})).toBeGreaterThan(0.6);
});

test("what is told by pictures alone fits beside another in a dark room", () => {
	const dark = Object.entries(asksOf).filter(([, { as }]) =>
		(as.of as readonly string[]).includes("in-the-dark"),
	);
	expect(dark.map(([name]) => name).toSorted()).toEqual([
		"cutbalance",
		"foldstring",
		"foldwall",
		"letterwall",
		"movetree",
		"paddlegame",
		"periodictable",
		"shapescreen",
	]);
	for (const [name] of dark) {
		const [wide, high] = registered.props[name]!.room!({
			as: "in-the-dark",
		}).size;
		expect(wide).toBeLessThan(1.2);
		expect(high).toBeLessThan(1.6);
		const drawn = screensDrawn[name as ScreenName]({ as: "in-the-dark" });
		for (const t of [-Infinity, Infinity, 0, 7.3]) drawn.runs!(t);
		drawn.dispose();
	}
});

test("whatever may be asked of them has a name in Japanese", () => {
	const all = [...Object.keys(asksOf), "gogame", ...Object.keys(games)];
	for (const name of all)
		for (const [value, one] of Object.entries(
			registered.props[name]!.values ?? {},
		)) {
			expect(valueOf(value)).not.toBe(value);
			for (const word of (one as Choice).of)
				expect(wordOf(word)).not.toBe(word);
		}
});

test.each(Object.keys(games))("%s is a light file", async (name) => {
	const files = Object.values(
		(games[name as keyof typeof games] as { files?: Record<string, string> })
			.files ?? { any: name },
	);
	for (const file of new Set(files)) {
		const { size } = Bun.file(
			join(import.meta.dir, "../src/props/modelled/assets", `${file}.glb`),
		);
		// (Sixty people and thirty boards are more.)
		expect(size).toBeGreaterThan(0);
		expect(size).toBeLessThanOrEqual(name === "chessrows" ? 90_000 : 32_000);
	}
});
