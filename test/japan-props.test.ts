import { expect, test } from "bun:test";
import {
	blindDrop,
	fanLeaves,
	gatheredRice,
	scrollWidth,
	strungCash,
} from "../src/algorithms/japan-tools";
import { bow } from "../src/things/bow";
import { courtdesk } from "../src/things/courtdesk";
import { ebira } from "../src/things/ebira";
import { hiogi } from "../src/things/hiogi";
import { scabbard } from "../src/things/scabbard";
import { stool } from "../src/things/stool";
import { made } from "../scripts/play/made";
import { drawnBy } from "../src/props/made-drawn";
import { heldOf } from "../src/props/made";

test("the fan opens about its pin, the blind rolls up from the bottom and the scroll transfers paper", () => {
	for (const paper of [true, false]) {
		const ribs = fanLeaves(15, 1, paper);
		expect(ribs.length).toBe(15);
		for (const rib of ribs) expect(rib.at(0)[0]).toBeCloseTo(0);
		const kind = paper ? "paper" : "cypress";
		expect(hiogi({ kind, open: 1 }).size[0]).toBeGreaterThan(
			hiogi({ kind, open: 0 }).size[0] * 5,
		);
	}
	const down = blindDrop(2, 0),
		up = blindDrop(2, 1);
	expect(down.drop).toBeCloseTo(2);
	expect(up.slats.length).toBe(1);
	expect(up.radius).toBeGreaterThan(down.radius);
	const start = scrollWidth(0.7, 0),
		end = scrollWidth(0.7, 1);
	expect(start.left).toBeCloseTo(end.right);
	expect(start.right).toBeCloseTo(end.left);
	expect(start.spread).toBe(end.spread);
	expect(end.offset).toBeGreaterThan(start.offset);
});

test("a new angle moves the markings of the heaven disc and leaves the base still", () => {
	const a = courtdesk({ angle: 0 }),
		b = courtdesk({ angle: 125 });
	expect(a.size).toEqual(b.size);
	const shape = (thing: typeof a, key: string) =>
		thing.parts.find((p) => p.stuff === key)!.shape.position;
	expect(shape(a, "lacquer")).toEqual(shape(b, "lacquer"));
	expect(shape(a, "gold")).not.toEqual(shape(b, "gold"));
});

test("stems share the tie and a fixed seed, coins keep their spacing on a sagging cord", () => {
	const first = gatheredRice(22, 9),
		second = gatheredRice(22, 9);
	for (const [i, stem] of first.entries()) {
		expect(stem(1)).toEqual(second[i]!(1));
		expect(Math.abs(stem(0.29)[0])).toBeLessThan(1e-6);
	}
	for (const sag of [0, 0.5, 1]) {
		const coins = strungCash(36, sag);
		expect(coins.length).toBe(36);
		for (const [i, coin] of coins.slice(1).entries()) {
			const last = coins[i]!;
			expect(Math.hypot(coin.x - last.x, coin.y - last.y)).toBeCloseTo(
				0.0048,
				5,
			);
		}
	}
});

test("the long upper limb, slung sword, right hip quiver and mask keep their separate attachments", () => {
	const [top, bottom] = bow({ like: "yumi", long: 2.2 }).strung!.ends;
	expect(-top[0]).toBeGreaterThan(bottom[0] * 1.7);
	expect(ebira({ arrows: 0 }).size[1]).toBeLessThan(
		ebira({ arrows: 16 }).size[1],
	);
	for (const holds of ["nothing", "sword"] as const) {
		const sword = scabbard({ blade: "tachi", holds });
		expect(sword.slung).toBe(true);
		const y = sword.parts.flatMap(({ shape }) =>
			Array.from(shape.position).filter((_, i) => i % 3 === 1),
		);
		expect(Math.min(...y)).toBeCloseTo(0, 3);
	}
	expect(scabbard().slung).toBeUndefined();
	for (const [key, on] of [
		["ebira", "quiver"],
		["nohmask", "noh"],
		["scabbard", "waist"],
	] as const) {
		const p = drawnBy(made[key]!.make)(
			key === "scabbard" ? { blade: "tachi" } : {},
		);
		try {
			expect(p.wears?.on).toBe(on);
			if (key === "scabbard") expect(p.wears?.slung).toBe(true);
		} finally {
			p.dispose();
		}
	}
	expect(stool({ seat: "shogi" }).spots?.seat).toBeDefined();
});

test("every shape in the shared prop families can be placed or held in a script", () => {
	for (const [key, kinds] of Object.entries({
		hiogi: ["cypress", "paper"],
		shitsurai: ["kicho", "misu", "byobu", "hata", "jinmaku", "kaidate"],
		courtpage: [
			"branch",
			"folded",
			"poem",
			"mokkan",
			"hitogata",
			"charm",
			"order",
			"oath",
			"sutra",
			"emaki",
			"calendar",
		],
		courtdesk: ["shikiban", "suzuribako", "todai", "koto"],
		saho: [
			"shaku",
			"gohei",
			"egoro",
			"chasen",
			"chashaku",
			"hishaku",
			"juzu",
			"bachi",
		],
		utsuwa: [
			"tsubo",
			"kame",
			"takatsuki",
			"usu",
			"chawan",
			"chaire",
			"wan",
			"zen",
			"kotsuzumi",
			"otsuzumi",
		],
		ine: ["rice", "basket", "cash"],
		ishibocho: [],
		dotaku: [],
		biwa: [],
		nohmask: [],
		ebira: [],
		tategine: [],
	})) {
		for (const kind of kinds.length ? kinds : [""]) {
			const prop = heldOf(made[key]!.make, kind ? { kind } : {});
			expect(prop.size.every((n) => Number.isFinite(n) && n > 0)).toBe(true);
			if (["ebira", "nohmask", "shitsurai", "courtdesk"].includes(key))
				continue;
			expect(prop.grips.right).toBeDefined();
			if (!["saho", "hiogi", "ishibocho"].includes(key))
				expect(prop.grips.left).toBeDefined();
		}
	}
});
