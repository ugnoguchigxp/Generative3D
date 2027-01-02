import { afterEach, describe, expect, test } from "bun:test";
import { Mesh } from "three";
import {
	codeOf,
	lookPrompt,
	mendPrompt,
	planOf,
	planPrompt,
	redrawPrompt,
	writePrompt,
} from "../scripts/made/ask";
import {
	type Asks,
	cagePolicy,
	caged,
	redrawnWith,
	scalesFor,
} from "../scripts/made/cage";
import {
	askedFor,
	between,
	captioned,
	type Described,
	describedForm,
	firstValues,
	momentForm,
	planForm,
} from "../scripts/made/forms";
import { cameraFor, openScene } from "../scripts/made/player";
import { drawing, plan, seesaw } from "./fixtures/seesaw";

const workers: Worker[] = [];
afterEach(() => workers.splice(0).forEach((it) => it.terminate()));
/** Runs one of our own programs as the cage does, but for the cage: only a browser has that (studio/tests/e2e). */
function run(code: string) {
	const { run } = caged(code);
	const worker = new Worker(
		URL.createObjectURL(new Blob([run], { type: "text/javascript" })),
	);
	workers.push(worker);
	const waits = new Map<
		unknown,
		(it: { answer: never; error?: string }) => void
	>();
	worker.onmessage = ({ data }) => waits.get(data.id)?.(data);
	let id = 0;
	const ready = new Promise((done, fail) => {
		waits.set("run", done);
		worker.onerror = (event) => fail(new Error(event.message));
	});
	return async <K extends keyof Asks>(
		ask: K,
		asked: Asks[K]["asked"],
	): Promise<Asks[K]["answer"]> => {
		await ready;
		const { answer, error } = await new Promise<{
			answer: never;
			error?: string;
		}>((done) => {
			waits.set(++id, done);
			worker.postMessage({ id, ask, ...asked });
		});
		if (error !== undefined) throw new Error(error);
		return answer;
	};
}
const moments = async (ask: ReturnType<typeof run>, far: number, t: number) =>
	momentForm.parse(
		(
			await ask("moments", {
				views: [{ values: { far, side: "right" }, t }],
				per: { force: 0.01 },
			})
		)[0],
	);

describe("a model in its worker", () => {
	test("tells what it is, how large it gets, and what is there at a moment", async () => {
		const ask = run(seesaw());
		const described = describedForm.parse(await ask("describe", {}));
		expect(firstValues(described)).toEqual({ far: 1, side: "right" });
		const { first, top, tried } = await ask("search", {});
		// (A scale no quantity has is measured by what is drawn with it, not taken for as large as one.)
		const loose = seesaw("up")
			.replace(
				"scales = { force:",
				'scales = { warm: { unit: "°C", reach: 2, most: 3 }, force:',
			)
			.replace(
				/(function things\([^)]*\) \{)/,
				'$1 scaled("warm", 40 + Math.abs(s.x));',
			);
		const warm = await run(loose)("search", {});
		expect(warm.first.warm).toBe(42);
		expect(warm.top.warm).toBe(44);
		expect([first, top]).toEqual([{ force: 98 }, { force: 98 }]);
		// (Each of nine places with each of two sides, and each by itself, at five times; and the first at 24.)
		expect(tried).toBe(24 + 5 * (9 + 9 * 2 + 2));
		const moment = await moments(ask, 1.5, 2);
		expect(moment.q.turning).toBeCloseTo(147);
		expect(captioned(described, moment)).toBe("回す強さは 147.0 N·m です。");
	});

	test("is found to keep its word, or not", async () => {
		const per = { force: 0.01 };
		expect(await run(seesaw())("check", { per })).toEqual({
			faults: [],
			idle: [],
			held: [0],
			broken: [],
		});
		const { broken } = await run(seesaw("down"))("check", { per });
		expect(broken).toHaveLength(1);
		expect(broken[0]!.why).toContain("turning was to go down");
		// (The same but for a little is the same.)
		const nearly = seesaw("same").replace(
			"against: { far: 0.5 }",
			"against: { far: 1.96 }",
		);
		expect((await run(nearly)("check", { per })).held).toEqual([0]);
	});

	test("may not remember what it was asked before, nor give what is no number", async () => {
		const per = { force: 0.01 };
		const remembers = seesaw().replace("10 * G", "(kept += 1) * G");
		const { faults } = await run(`let kept = 0;\n${remembers}`)("check", {
			per,
		});
		expect(faults[0]).toContain("must keep nothing");
		const none = run(
			seesaw("up", "v = { ...v, far: v.far > 1.9 ? NaN : v.far };"),
		);
		expect(none("search", {})).rejects.toThrow("solve gives NaN for turning");
	});

	test("is found to have a value that changes nothing, whatever the others are", async () => {
		const per = { force: 0.01 };
		const which = 'v.side === "right" ? 1 : -1';
		const found = async (code: string) =>
			(await run(code)("check", { per })).idle;
		expect(await found(seesaw().replace(which, "1"))).toEqual(["side"]);
		// (Some change something only where another is far from where it begins.)
		const seldom = `v.far > 1.9 && v.side === "left" ? -1 : 1`;
		expect(await found(seesaw().replace(which, seldom))).toEqual([]);
	});

	test("has neither chance nor a clock, and says where it goes wrong", async () => {
		const chance = run(seesaw("up", "v = { ...v, far: Math.random() };"));
		const [a, b] = [
			await moments(chance, 1, 1),
			await moments(
				run(seesaw("up", "v = { ...v, far: Math.random() };")),
				1,
				1,
			),
		];
		expect(a.q).toEqual(b.q);
		const clock = run(seesaw("up", "Date.now();"));
		expect(moments(clock, 1, 1)).rejects.toThrow();
		expect(run("const params = {};")("describe", {})).rejects.toThrow(
			"there is no function solve",
		);
	});

	test("is drawn anew without its sums being touched, even twice", async () => {
		const once = redrawnWith(seesaw(), drawing.replace("reach: 2", "reach: 9"));
		const ask = run(redrawnWith(once, drawing));
		const { scales, looks } = describedForm.parse(await ask("describe", {}));
		expect([scales.force!.reach, looks]).toEqual([2, [0.5, 1, 2, 3]]);
		const moment = await moments(ask, 1.5, 2);
		expect(moment.q).toEqual((await moments(run(seesaw()), 1.5, 2)).q);
		expect(moment.things.find((it) => it.id === "load")!.is).toBe("ball");
	});
});

test("what stands for a quantity is as long as asked at first, and never longer than there is room for", () => {
	const scales = {
		way: { unit: "m", reach: 1, most: 3 },
		force: { unit: "N", reach: 1, most: 3 },
	};
	const found = { first: { way: 2, force: 2 }, top: { way: 4, force: 20 } };
	expect(scalesFor({ scales }, found)).toEqual({ way: 0.5, force: 0.15 });
	// (What was there before stays, so that before and after can be compared.)
	expect(scalesFor({ scales }, found, { way: 7 }).way).toBe(7);
	const none = scalesFor({ scales }, { first: { way: 0 }, top: { way: 0 } });
	expect(Object.values(none).every((it) => Number.isFinite(it) && it > 0)).toBe(
		true,
	);
});

describe("the player", () => {
	const described = {
		quantities: { pull: { label: "力", unit: "N", digits: 0, scale: "force" } },
	} as unknown as Described;
	const moment = (things: unknown[]) =>
		momentForm.parse({ q: { pull: 10 }, caption: "", things });

	test("makes every kind of thing, keeps what stays, and takes out what goes", () => {
		const shown = openScene(described, { force: 0.1 });
		const square = [
			[0, 0],
			[1, 0],
			[1, 1],
		];
		const line = [
			[0, 0, 0],
			[1, 1, 0],
		];
		const all = [
			{ is: "box", size: [1, 1, 1] },
			{ is: "ball", r: 1 },
			{ is: "cylinder", r: 1, h: 1 },
			{ is: "cone", r: 1, h: 1 },
			{ is: "ring", r: 1 },
			{ is: "tube", points: line, r: 0.1 },
			{ is: "turned", profile: square, sweep: 180 },
			{ is: "plate", outline: square, holes: [square] },
			{ is: "sheet", rows: [line, line] },
			{ is: "balls", points: line, r: [0.1], color: ["#ff0000"] },
			{ is: "line", points: line },
			{ is: "arrow", dir: [0, 1, 0], of: "pull", value: 10 },
			{
				is: "graph",
				size: [2, 1],
				x: [0, 1],
				y: [0, 1],
				lines: [{ color: "red", points: square }],
			},
		].map((it) => ({ ...it, id: it.is }));
		const labels = shown.show(moment([...all, { is: "label", text: "名前" }]));
		expect(labels).toEqual([{ text: "名前", at: [0, 0, 0] }]);
		const root = shown.scene.children.at(-1)!;
		expect(root.children).toHaveLength(all.length);
		const box = root.children[0] as Mesh;
		shown.show(moment([{ ...all[0], at: [3, 0, 0] }]));
		expect(root.children).toEqual([box]);
		expect(box.position.x).toBe(3);
		shown.close();
		expect(root.children).toEqual([]);
	});

	test("draws an arrow as long as the value says, and turns it when that is below nothing", () => {
		const shown = openScene(described, { force: 0.1 });
		const arrow = { is: "arrow", at: [0, 0, 5], dir: [0, 1, 0], of: "pull" };
		shown.show(moment([{ ...arrow, value: 20 }]));
		expect(shown.box().max.y).toBeCloseTo(2);
		shown.show(moment([{ ...arrow, value: -20 }]));
		expect(shown.box().min.y).toBeCloseTo(-2);
		expect(() =>
			shown.show(moment([{ ...arrow, of: "other", value: 1 }])),
		).toThrow("an arrow of other, which has no scale");
		const none = { is: "arrow", of: "pull", value: 1 };
		expect(() => moment([none])).toThrow("an arrow needs a dir");
		const older = { ...none, toward: [0, 1, 0], value: 30 };
		shown.show(moment([older]));
		expect(shown.box().max.y).toBeCloseTo(3);
		// (A line is never a slab, whatever unit its thickness was meant in.)
		const line = {
			is: "line",
			points: [
				[0, 0, 0],
				[1, 0, 0],
			],
		};
		shown.show(moment([{ ...line, thick: 5 }]));
		expect(shown.box().max.y).toBeLessThan(0.1);
		const names = Array(41).fill({ is: "label", text: "" });
		expect(() => shown.show(moment(names))).toThrow("too many labels");
		const twice = { id: "a", is: "ball", r: 1 };
		expect(() => shown.show(moment([twice, twice]))).toThrow("two things a");
	});

	test("moves back until all is in the picture", () => {
		const shown = openScene(described, {});
		shown.show(moment([{ is: "box", size: [20, 1, 1] }]));
		const camera = {
			eye: [0, 0, 5] as [number, number, number],
			to: [0, 0, 0] as [number, number, number],
			fov: 35,
		};
		const near = cameraFor({ camera }, 16 / 9).camera;
		const far = cameraFor({ camera }, 16 / 9, shown.box()).camera;
		expect(near.position.z).toBeCloseTo(5);
		expect(far.position.z).toBeGreaterThan(12);
	});
});

describe("what an AI is asked", () => {
	const said = [{ request: "シーソーは？", says: "支点が要ります。" }];

	test("only a bare role title at the start of a chat asks to show the actor", () => {
		const hint = "その役の演者を見せる scene";
		for (const title of ["教皇", " 神父 "])
			expect(planPrompt(title).user).toContain(hint);
		expect(planPrompt("教皇とは？").user).not.toContain(hint);
		expect(planPrompt("教皇フランシスコ").user).not.toContain(hint);
		expect(planPrompt("教皇", { said }).user).not.toContain(hint);
		expect(planPrompt("教皇", { scene: true }).user).not.toContain(hint);
	});

	test("what is to be made, with what is there and what was said", () => {
		expect(planPrompt("なぜ？", {}).user).toContain("今見えている物：無し");
		expect(planPrompt("なぜ？", { scene: true }).user).toContain("場面");
		const { user } = planPrompt("もっと遠くなら？", {
			said,
			model: {
				code: "the program",
				plan,
				values: { far: 1 },
				against: { far: 0.5 },
				params: {},
				quantities: {},
				assumes: ["板はしならない"],
			},
		});
		for (const part of [
			"支点が要ります。",
			'{"far":1}',
			'{"far":0.5}',
			"板はしならない",
			"もっと遠くなら？",
		])
			expect(user).toContain(part);
		expect(user).not.toContain("the program");
		expect(planOf(JSON.stringify(plan))).toEqual(plan);
	});

	test("the model, its mending, and its drawing without the sums", () => {
		const { user } = writePrompt("なぜ？", plan);
		expect(user).toContain("0. 重りを遠くへ置く → 回す強さが増える (textbook)");
		expect(user).not.toContain("how two cases differ");
		expect(
			writePrompt("なぜ違うの？", { ...plan, beside: true }).user,
		).toContain("how two cases differ");
		expect(
			writePrompt("では？", plan, { code: "CODE", values: { far: 2 } }).user,
		).toContain('at the values {"far":2}:\nCODE');
		expect(mendPrompt("なぜ？", plan, "CODE", ["it is dark"]).user).toContain(
			"- it is dark",
		);
		const picture = { type: "image/jpeg" as const, data: "AAAA" };
		expect(lookPrompt("なぜ？", plan, "回す強さ 1", picture).picture).toBe(
			picture,
		);
		const redraw = redrawPrompt(
			"なぜ？",
			plan,
			"CODE",
			["矢印が小さい"],
			picture,
		);
		expect(
			Object.keys((redraw.schema as { properties: object }).properties),
		).toEqual(["drawing"]);
		expect(codeOf('{"code":"x"}')).toBe("x");
		expect(() => codeOf('{"code":""}')).toThrow();
	});

	test("a plan has room for no more than can be shown", () => {
		expect(
			planForm.safeParse({ ...plan, core: Array(4).fill("a") }).success,
		).toBe(false);
	});
});

test("the cage lets a program reach nothing", () => {
	expect(cagePolicy).toContain("default-src 'none'");
	expect(cagePolicy).toStartWith("sandbox allow-scripts;");
	expect(cagePolicy).not.toContain("allow-same-origin");
	expect(cagePolicy).not.toContain("'self' blob:");
});

test("values go from some to others by their steps, and a choice is made at once", () => {
	const { params } = describedForm.parse({
		params: {
			far: { label: "", min: 0.2, max: 2, step: 0.1, initial: 1 },
			side: {
				label: "",
				of: [
					{ value: "a", label: "" },
					{ value: "b", label: "" },
				],
				initial: "a",
			},
		},
		quantities: { turning: { label: "" } },
		camera: { eye: [0, 0, 1], to: [0, 0, 0] },
		long: 1,
		looks: [0],
	});
	const [from, to] = [
		{ far: 2, side: "a" },
		{ far: 0.55, side: "b" },
	];
	const at = (much: number) => between({ params }, from, to, much);
	expect(at(-1)).toEqual({ far: 2, side: "b" });
	expect(at(0.5)).toEqual({ far: 1.3, side: "b" });
	expect(at(1)).toEqual(to);
	expect(askedFor({ params, claims: [] })).toBeUndefined();
	const claim = { against: {}, quantity: "turning" };
	expect(
		askedFor({
			params,
			claims: [
				{ ...claim, of: 1, set: { far: 0.5 }, way: "down" },
				{ ...claim, of: 0, set: { far: 2 }, way: "up" },
			],
		}),
	).toEqual({ from: { far: 1, side: "a" }, to: { far: 2, side: "a" } });
});
