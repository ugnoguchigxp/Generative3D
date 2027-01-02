import { describe, expect, it, vi } from "bun:test";
import {
	firstValues,
	type Described,
	type Plan,
	type Program,
} from "@shared/made";
import type { OpenWork } from "@shared/schemas/works";
import { plan as model } from "../../../../../test/fixtures/seesaw";
import { fakeServer } from "../../../test/server";
import type { Seen } from "./drawn/room";
import { createMaker } from "./maker";
import type { MadeServer } from "./server";

const described = {
	params: {
		far: {
			label: "重りの位置",
			unit: "m",
			min: 0,
			max: 2,
			step: 0.1,
			initial: 1,
		},
		side: {
			label: "側",
			of: [
				{ value: "a", label: "あ" },
				{ value: "b", label: "い" },
			],
			initial: "a",
		},
	},
	quantities: {},
	assumes: [],
} as unknown as Described;
const signal = () => new AbortController().signal;
const asked = { revision: 1, request: "なぜ？" };
const picture = { type: "image/jpeg" as const, data: "AAAA" };

/** Everybody that a maker needs, who do as they are told. `faults`: of each program that is tried, by its text. */
function begun(
	plan: Partial<Plan> = {},
	{
		faults = {},
		idle = {},
		broken = {},
		there = false,
	}: {
		faults?: Record<string, string[]>;
		idle?: Record<string, string[]>;
		broken?: Record<string, number[]>;
		there?: boolean;
	} = {},
) {
	const { opened } = fakeServer();
	const open: OpenWork = { ...opened(), version: 2 };
	const closed: string[] = [];
	const server = {
		plan: vi.fn(async () => ({ ...model, ...plan })),
		write: vi.fn(async () => ({ code: "one" })),
		mend: vi.fn(async () => ({ code: "two" })),
		look: vi.fn(async () => ({ weak: ["小さい"], doubts: ["桁が違う"] })),
		redraw: vi.fn(async () => ({ drawing: "const things = 1;" })),
		keep: vi.fn(async () => open),
		view: vi.fn(async () => {}),
	} satisfies MadeServer;
	const scene = vi.fn(async () => ({
		...open,
		made: [],
		says: "場面です。",
		without: [],
	}));
	const seen = {
		version: open.version,
		values: firstValues(described),
		...(there && {
			described,
			model: { player: 1, code: "was", plan: model, per: { force: 7 } },
		}),
	} as Seen;
	const room = {
		now: () => seen,
		answer: vi.fn(),
		carry: vi.fn(() => vi.fn()),
		doubt: vi.fn(),
	};
	const tools = {
		tried: vi.fn(async (code: string) => ({
			per: { force: 1 },
			held: [],
			faults: faults[code] ?? [],
			idle: idle[code] ?? [],
			broken: (broken[code] ?? []).map((of) => ({ of, why: "it goes down" })),
			...(!faults[code] && {
				program: {
					code,
					described: { looks: [1], params: { far: { label: "重りの位置" } } },
					close: () => void closed.push(code),
				} as unknown as Program,
			}),
		})),
		sheetOf: vi.fn(async () => ({ picture, changes: [0, 9] })),
		numbersOf: vi.fn(async () => "回す強さ 1"),
	};
	const maker = createMaker(server, scene, room, tools);
	const settled = () =>
		vi.waitFor(() => expect(maker.now().improving).toBe(false));
	return { server, scene, room, tools, maker, open, closed, settled };
}

describe("what becomes of a request", () => {
	it("is a scene where people do something, and words where nothing is to be seen", async () => {
		const one = begun({ kind: "scene" });
		expect((await one.maker.ask(asked, signal())).says).toBe("場面です。");
		expect(one.server.keep).not.toHaveBeenCalled();
		const other = begun({ kind: "words" });
		expect((await other.maker.ask(asked, signal())).says).toBe(model.says);
		expect(other.server.keep).toHaveBeenCalledWith({
			...asked,
			says: model.says,
		});
		expect(other.server.write).not.toHaveBeenCalled();
	});

	it("is a model, told in words first, looked at after, and offered in a better picture", async () => {
		const { maker, server, room, open, closed, settled } = begun();
		const steps = new Set<string>();
		maker.subscribe(() =>
			steps.add(`${maker.now().step}${maker.now().plan ? "+" : ""}`),
		);
		await maker.ask(asked, signal());
		expect([...steps]).toEqual([
			"planning",
			"planning+",
			"writing+",
			"trying+",
			"undefined+",
		]);
		expect(server.keep).toHaveBeenCalledWith(
			expect.objectContaining({
				model: {
					player: 1,
					code: "one",
					plan: model,
					per: { force: 1 },
					doubts: [],
				},
			}),
		);
		await settled();
		expect(server.look).toHaveBeenCalledWith(
			expect.objectContaining({
				picture,
				changes: ["重りを遠くへ置く → 回す強さが増える"],
			}),
			expect.anything(),
		);
		expect(room.doubt).toHaveBeenCalledWith(["桁が違う"], open.version);
		const { better } = maker.now();
		expect(better!.of).toBe(open.version);
		expect(better!.model.code).toContain("const things = 1;");
		expect(better!.model.doubts).toEqual(["桁が違う"]);
		// (Every program that was tried is ended.)
		expect(closed).toHaveLength(3);
		// (Not over another model that somebody has gone back to.)
		const { version } = room.now();
		room.now().version = 7;
		expect(await maker.take({ ask: async () => ({}) })).toBeUndefined();
		room.now().version = version;
		const says = await maker.take({
			ask: async (_, __, by) => {
				await by!({ revision: 2, request: "" }, signal());
				return {};
			},
		});
		expect(says).toContain("計算は同じです");
		expect(server.keep).toHaveBeenLastCalledWith({
			revision: 2,
			says: says!,
			model: better!.model,
		});
		expect(maker.now().better).toBeUndefined();
	});

	it("is mended once: what a textbook says otherwise is told, and what does not run is not shown", async () => {
		const against = begun({}, { broken: { one: [0, 1], two: [0] } });
		await against.maker.ask(asked, signal());
		const [{ faults }] = against.server.mend.mock.calls[0]! as unknown as [
			{ faults: string[] },
		];
		// (That a board bends is no matter of the textbook.)
		expect(faults).toHaveLength(1);
		await against.settled();
		// (It is told with the model itself, whatever becomes of looking at the picture.)
		const doubtOf = ({ server }: typeof against) =>
			(
				server.keep.mock.calls[0]! as unknown as [
					{ model: { doubts: string[] } },
				]
			)[0].model.doubts[0];
		expect(doubtOf(against)).toContain("教科書では");
		// (A value that does nothing is told of, and takes nothing away.)
		const idle = begun({}, { idle: { one: ["far"], two: ["far"] } });
		await idle.maker.ask(asked, signal());
		await idle.settled();
		expect(idle.server.mend).toHaveBeenCalledTimes(1);
		expect(doubtOf(idle)).toContain("「重りの位置」を変えても");
		const never = begun({}, { faults: { one: ["dark"], two: ["darker"] } });
		const { says } = await never.maker.ask(asked, signal());
		expect(says).toStartWith(model.says);
		expect(says).toContain("作れませんでした");
		expect(says).toContain("darker");
		expect(never.server.keep).toHaveBeenCalledWith({ ...asked, says });
	});

	it("is other values of the model that is there, as far as it has them", async () => {
		const { maker, room, server } = begun(
			{
				kind: "values",
				set: [
					{ name: "far", value: 9 },
					{ name: "side", value: "c" },
					{ name: "none", value: 1 },
				],
			},
			{ there: true },
		);
		await maker.ask(asked, signal());
		expect(room.answer).toHaveBeenCalledWith(
			{ far: 1, side: "a" },
			{ far: 2, side: "a" },
		);
		expect(server.write).not.toHaveBeenCalled();
		expect(server.plan).toHaveBeenCalledWith(
			{ ...asked, model: { ...described, values: { far: 1, side: "a" } } },
			expect.anything(),
		);
	});

	it("is the model written anew at its scales, where no value answers", async () => {
		const { maker, server, tools, settled } = begun(
			{ kind: "rewrite" },
			{ there: true },
		);
		await maker.ask(asked, signal());
		expect(server.write).toHaveBeenCalledWith(
			expect.objectContaining({ values: { far: 1, side: "a" } }),
			expect.anything(),
		);
		expect(tools.tried).toHaveBeenCalledWith(
			"one",
			{ force: 7 },
			expect.anything(),
		);
		await settled();
	});

	it("stays without a better picture where there is none, or its numbers are others", async () => {
		const clear = begun();
		clear.server.look.mockResolvedValueOnce({ weak: [], doubts: [] });
		await clear.maker.ask(asked, signal());
		await clear.settled();
		expect(clear.server.redraw).not.toHaveBeenCalled();
		const other = begun();
		other.tools.numbersOf
			.mockResolvedValueOnce("回す強さ 1")
			.mockResolvedValueOnce("回す強さ 2");
		await other.maker.ask(asked, signal());
		await other.settled();
		expect([clear, other].map((it) => it.maker.now().better)).toEqual([
			undefined,
			undefined,
		]);
		expect(await other.maker.take({ ask: async () => ({}) })).toBeUndefined();
	});

	it("leaves the words where nothing came, and nobody looks on when more is asked", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { maker, server, settled } = begun();
		server.write.mockRejectedValueOnce(new Error("gone"));
		await expect(maker.ask(asked, signal())).rejects.toThrow("gone");
		expect(maker.now().step).toBeUndefined();
		expect(maker.said()).toBe(model.says);
		const looks: AbortSignal[] = [];
		server.look.mockImplementation((async (_: unknown, signal: AbortSignal) => {
			looks.push(signal);
			await new Promise((_, fail) =>
				signal.addEventListener("abort", () => fail(signal.reason)),
			);
		}) as unknown as (typeof server)["look"]);
		await maker.ask(asked, signal());
		await vi.waitFor(() => expect(looks).toHaveLength(1));
		server.plan.mockResolvedValueOnce({ ...model, kind: "words" });
		await maker.ask(asked, signal());
		expect(looks[0]!.aborted).toBe(false);
		server.plan.mockResolvedValueOnce({ ...model, kind: "scene" });
		await maker.ask(asked, signal());
		expect(looks[0]!.aborted).toBe(true);
		await settled();
		server.look.mockRejectedValueOnce(new Error("no answer"));
		await maker.ask(asked, signal());
		await settled();
		expect(warn).toHaveBeenCalledTimes(1);
		maker.close();
		warn.mockRestore();
	});
});
