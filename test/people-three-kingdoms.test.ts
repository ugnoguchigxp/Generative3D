import { expect, test } from "bun:test";
import { Quaternion, Vector3 } from "three";
import { settled } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { headReader } from "../src/people/hair-head";
import { bent, moved } from "../src/people/rig";
import { understood } from "../src/people/understood";
import { model } from "./people.fixture";

const { rig, dress } = dresser(model);
const read = headReader(model, rig);

test.each([
	["kongming", "guanJin", "hanRobe", "craneCloak", "longGoatee"],
	["liuBei", "mianGuan", "courtRobe", "none", "longGoatee"],
	["guanYu", "warScarf", "battleRobe", "hanArmour", "flowingBeard"],
	["liuBeiVisit", "travelCap", "travelRobe", "none", "longGoatee"],
	["zhangFei", "warScarf", "hanTunic", "mirrorArmour", "tigerBeard"],
	["zhaoYun", "plumedHelmet", "battleRobe", "scaleArmour", "none"],
	["caoCao", "beamCrown", "brocadeRobe", "none", "longGoatee"],
	["zhouYu", "silkScarf", "battleRobe", "commandCoat", "none"],
	["sunQuan", "princeCap", "brocadeRobe", "none", "full"],
	["zhugeJin", "hanCap", "hanRobe", "envoyCoat", "longGoatee"],
	["huangZhong", "plumedHelmet", "battleRobe", "hanArmour", "longFull"],
	["caoRen", "hanHelmet", "hanTunic", "scaleArmour", "full"],
	["xiahouDun", "hanHelmet", "battleRobe", "hanArmour", "longFull"],
	["luBu", "pheasantCrown", "battleRobe", "mirrorArmour", "none"],
] as const)(
	"the costume of %s includes headwear and whiskers",
	(role, hat, top, over, beard) => {
		const costume = "threeKingdoms." + role;
		for (const seed of [4, 15, 23]) {
			const person = settled(understood({ seed, costume }));
			expect(person.hair.hat).toBe(hat);
			expect(person.wear).toMatchObject({ top, over });
			expect(person.look.beard).toBe(beard);
		}
		const { pieces } = dress(settled({ seed: 4, costume }));
		for (const name of [
			"hat",
			beard === "none" ? "none" : "beard",
			top,
			over,
		].filter((name) => name !== "none")) {
			const piece = pieces.find((p) => p.name === name)!;
			expect(piece.index.length).toBeGreaterThan(0);
			expect(piece.at.every(Number.isFinite)).toBe(true);
			expect(piece.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test.each([
	["zhangFei", "warScarf", "heavyArmour"],
	["guanYu", "warScarf", "heavyScales"],
	["zhaoYun", "travelCap", "heavyScales"],
	["huangZhong", "travelCap", "heavyArmour"],
	["caoRen", "hanCap", "heavyScales"],
	["xiahouDun", "warScarf", "heavyArmour"],
	["luBu", "travelCap", "heavyArmour"],
	["liuBei", null, "heavyScales"],
	["caoCao", null, "heavyArmour"],
	["zhouYu", null, "heavyScales"],
	["sunQuan", null, "heavyArmour"],
] as const)(
	"%s takes off the armour and helmet for a visit",
	(role, cap, mail) => {
		const costume = "threeKingdoms." + role;
		const as = (when: string) => settled({ seed: 12, costume: costume + when });
		const ready = as("Battle");
		const visiting = as(cap ? "Robe" : role === "liuBei" ? "Visit" : "");
		expect(ready.wear.over).toBe(mail);
		expect([
			"plumedHelmet",
			"wingedHelmet",
			"hanHelmet",
			"pheasantCrown",
		]).toContain(ready.hair.hat);
		expect(visiting.look.beard).toBe(ready.look.beard);
		expect(visiting.wear.glasses).toBe(ready.wear.glasses);
		if (cap) {
			expect(visiting.hair.hat).toBe(cap);
			expect(["hanRobe", "brocadeRobe"]).toContain(visiting.wear.top);
			expect(visiting.wear.over).toBe("none");
			expect(visiting.wear.shoulders).toBe("none");
		}
		const pieces = dress(ready).pieces;
		const shell = pieces.find((p) => p.name === mail)!;
		expect(shell.at.every(Number.isFinite)).toBe(true);
		expect(shell.normal.every(Number.isFinite)).toBe(true);
		expect(
			dress(visiting).pieces.some((p) => /armour|scales/i.test(p.name)),
		).toBe(false);
	},
);

test("the eye patch can be removed and an old general's beard starts white", () => {
	const ask = { seed: 37, costume: "threeKingdoms.xiahouDun" };
	const { pieces, made } = dress(settled(ask));
	const patch = pieces.find((p) => p.name === "eyePatch")!;
	const eye = model.marks.iris_l! * 3;
	expect(patch.at.every(Number.isFinite)).toBe(true);
	expect(patch.at[2]!).toBeGreaterThan(made.at[eye + 2]!);
	expect(Math.abs(patch.at[0]! - made.at[eye]!)).toBeLessThan(0.01);
	expect(
		dress(settled({ ...ask, wear: { glasses: "none" } })).pieces.some(
			(p) => p.name === "eyePatch",
		),
	).toBe(false);
	expect(
		settled({ seed: 9, costume: "threeKingdoms.huangZhong" }).look.hair,
	).toBe("white");
});

test("a bystander has none of the named leads' distinguishing clothes", () => {
	for (let seed = 1; seed <= 100; seed++) {
		const { hair, wear, look } = settled({ seed, costume: "threeKingdoms" });
		expect([
			"none",
			"hanHelmet",
			"warScarf",
			"kerchief",
			"hanCap",
			"headband",
		]).toContain(hair.hat);
		expect(["hanTunic", "hanRobe", "battleRobe"]).toContain(wear.top);
		expect(["none", "hanArmour"]).toContain(wear.over);
		expect(wear.glasses).toBe("none");
		expect(["tigerBeard", "flowingBeard"]).not.toContain(look.beard);
	}
});

test("a beard on another costume rests on the chest as the head turns", () => {
	const person = settled(
		understood({
			seed: 17,
			costume: "threeKingdoms.official",
			hair: { hat: "guanJin" },
			look: { beard: "flowingBeard" },
		}),
	);
	expect(person.hair.hat).toBe("guanJin");
	expect(person.wear.top).toBe("hanRobe");
	expect(person.wear.over).toBe("none");
	const { made, pieces } = dress(person);
	const { chest, chin } = read(made, []);
	const beard = pieces.find((p) => p.name === "beard")!;
	const turn = (angle: number) =>
		bent(
			beard.at,
			beard,
			moved(rig, made.joints, {
				turns: new Map([
					[
						"head",
						new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle),
					],
				]),
				hips: new Vector3(),
			}),
		);
	const front = turn(0),
		side = turn(0.55);
	let lowest = chin;
	let tips = 0;
	let roots = 0;
	for (let v = 0; v < beard.at.length; v += 3) {
		const y = beard.at[v + 1]!;
		const drift = Math.abs(side[v]! - front[v]!);
		lowest = Math.min(y, lowest);
		if (y <= chest) tips = Math.max(tips, drift);
		if (y >= chin) roots = Math.max(roots, drift);
	}
	expect(lowest).toBeLessThan(chest);
	expect(tips).toBeLessThan(0.002);
	expect(roots).toBeGreaterThan(0.02);
});
