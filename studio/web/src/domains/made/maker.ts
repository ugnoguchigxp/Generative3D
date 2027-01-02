/**
 * Has a model made for a question: first the answer in words, then the model, which is tried in its cage before anybody
 * sees it. Once it is there somebody else looks at the picture, and one that shows more is offered.
 */
import {
	fewDoubts,
	numbersOf,
	redrawnWith,
	sheetOf,
	tried,
	type Model,
	type Plan,
	type Program,
	type Values,
} from "@shared/made";
import type { OpenWork } from "@shared/schemas/works";
import type { Server, Session } from "../editor/session";
import type { Room } from "./drawn/room";
import type { MadeServer } from "./server";

export type Making = {
	step?: "planning" | "scene" | "writing" | "trying" | "mending" | undefined;
	/** What is being made, and the answer in words that is there before it. */
	plan?: Plan | undefined;
	/** Somebody looks at the picture of what is shown, or draws it better. */
	improving: boolean;
	/** The same with a better picture, for the version that it was made of. */
	better?: { of: number; model: Model } | undefined;
};
type Asked = Awaited<ReturnType<Server["ask"]>>;
type Tools = {
	tried: typeof tried;
	sheetOf: typeof sheetOf;
	numbersOf: typeof numbersOf;
};

const done = (open: OpenWork, says: string): Asked => ({
	...open,
	made: [],
	says,
	without: [],
});

export function createMaker(
	server: MadeServer,
	/** Has the scenes written on. */
	scene: Server["ask"],
	room: Pick<Room, "now" | "answer" | "carry" | "doubt">,
	tools: Tools = { tried, sheetOf, numbersOf },
) {
	let state: Making = { improving: false };
	let aside: AbortController | undefined;
	const listeners = new Set<() => void>();
	function set(now: Partial<Making>) {
		state = { ...state, ...now };
		for (const listener of listeners) listener();
	}

	/** Of what the AI says about values, those that the model has. */
	function known(all: Plan["set"], values: Values) {
		const { params = {} } = room.now().described ?? {};
		const found: Values = { ...values };
		for (const { name, value } of all) {
			const param = Object.hasOwn(params, name) ? params[name] : undefined;
			if (!param) continue;
			if ("of" in param) {
				if (param.of.some((one) => one.value === value)) found[name] = value;
			} else if (Number.isFinite(Number(value)))
				found[name] = Math.min(param.max, Math.max(param.min, Number(value)));
		}
		return found;
	}
	/** Which of what is certain the model tells otherwise. */
	const against = ({ expects }: Plan, broken: { of: number; why: string }[]) =>
		broken.flatMap(({ of, why }) =>
			expects[of]?.sure === "textbook" ? [{ ...expects[of], why }] : [],
		);

	async function made(
		asked: { revision: number; request: string },
		plan: Plan,
		signal: AbortSignal,
	) {
		const { described, values, model } = room.now();
		const anew = plan.kind !== "rewrite" || !described || !model;
		const it = { ...asked, plan };
		set({ step: "writing" });
		let { code } = await server.write(
			{ ...it, ...(!anew && { values }) },
			signal,
		);
		const was = anew ? undefined : model.per;
		set({ step: "trying" });
		let found = await tools.tried(code, was, signal);
		const faults = () => [
			...found.faults,
			...found.idle.map(
				(name) => `nothing but words or colours changes with ${name}`,
			),
			...against(plan, found.broken).map(
				({ change, effect, why }) =>
					`"${change} → ${effect}" is what a textbook says, but ${why}`,
			),
		];
		if (faults().length) {
			set({ step: "mending" });
			const wrong = faults();
			found.program?.close();
			({ code } = await server.mend({ ...it, code, faults: wrong }, signal));
			set({ step: "trying" });
			found = await tools.tried(code, was, signal);
		}
		return { ...found, code };
	}

	/** Looks at a model that is shown, and offers a better picture of it. Nothing is said if none comes of that. */
	async function improve(
		open: OpenWork,
		request: string,
		model: Model,
		program: Program,
	) {
		const { signal } = (aside = new AbortController());
		set({ improving: true });
		const { plan, code, per } = model;
		try {
			const { picture, changes: of } = await tools.sheetOf(program, per);
			const numbers = await tools.numbersOf(program, per);
			const about = { request, plan, picture };
			const changes = of.flatMap((i) => {
				const it = plan.expects[i];
				return it ? [`${it.change} → ${it.effect}`] : [];
			});
			const seen = await server.look({ ...about, numbers, changes }, signal);
			room.doubt(seen.doubts, open.version);
			if (!seen.weak.length) return;
			const { drawing } = await server.redraw(
				{ ...about, code, weak: seen.weak },
				signal,
			);
			const next = redrawnWith(code, drawing);
			const found = await tools.tried(next, undefined, signal);
			found.program?.close();
			if (!found.program || found.faults.length || signal.aborted) return;
			// (The sums are the same text. Should a number be another all the same, it is not the same model.)
			if (numbers !== (await numbersAgain(next, found.per, program, signal)))
				return;
			set({
				better: {
					of: open.version,
					model: {
						...model,
						code: next,
						per: found.per,
						doubts: fewDoubts([...(model.doubts ?? []), ...seen.doubts]),
					},
				},
			});
		} catch (error) {
			if (!signal.aborted) console.warn("The model was not looked at", error);
		} finally {
			program.close();
			if (aside?.signal === signal) {
				aside = undefined;
				set({ improving: false });
			}
		}
	}
	async function numbersAgain(
		code: string,
		per: Model["per"],
		was: Program,
		signal: AbortSignal,
	) {
		const { program } = await tools.tried(code, per, signal);
		if (!program) return undefined;
		try {
			return await tools.numbersOf(program, per, was.described.looks);
		} finally {
			program.close();
		}
	}
	const quit = () => {
		aside?.abort();
		aside = undefined;
		set({ better: undefined, improving: false });
	};

	return {
		now: () => state,
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		/** Answers a request: by words, by other values, by a model, or by a scene. Of the last it is told when it is there. */
		async ask(
			asked: { revision: number; request: string },
			signal: AbortSignal,
		): Promise<Asked> {
			const { revision, request } = asked;
			const seen = room.now();
			set({ step: "planning", plan: undefined });
			try {
				const { described } = seen;
				const plan = await server.plan(
					{
						revision,
						request,
						...(described && {
							model: {
								params: described.params,
								quantities: described.quantities,
								assumes: described.assumes,
								values: seen.values,
								...(seen.against && { against: seen.against }),
							},
						}),
					},
					signal,
				);
				// (What stays is looked at to the end: words and other values take nothing away.)
				const stays =
					plan.kind === "words" || (plan.kind === "values" && !!described);
				if (!stays) quit();
				if (plan.kind === "scene") {
					set({ step: "scene" });
					return await scene({ revision, request }, signal);
				}
				set({ plan });
				const { says } = plan;
				if (plan.kind === "words")
					return done(await server.keep({ revision, request, says }), says);
				if (plan.kind === "values" && described) {
					const values = known(plan.set, seen.values);
					const other = known(plan.against, seen.values);
					const open = await server.keep({ revision, request, says });
					room.answer(
						JSON.stringify(values) === JSON.stringify(other)
							? undefined
							: other,
						values,
					);
					return done(open, says);
				}
				const found = await made({ revision, request }, plan, signal);
				const { program, per, faults, code } = found;
				signal.throwIfAborted();
				if (!program || faults.length) {
					program?.close();
					const told = `${says}\n\n3Dの模型は作れませんでした。直させても、動かしてみる検査に通りませんでした（${(faults[0] ?? "").slice(0, 300)}）。言い方を変えて頼むと、できることがあります。`;
					return done(
						await server.keep({ revision, request, says: told }),
						told,
					);
				}
				const { params } = program.described;
				// (What a machine has found is known at once, and is said whether or not anybody looks at the picture.)
				const doubts = fewDoubts([
					...against(plan, found.broken).map(
						({ change, effect }) =>
							`教科書では「${change}」なら「${effect}」ですが、この模型ではそうなりません。`,
					),
					...found.idle.map(
						(name) =>
							`「${params[name]!.label}」を変えても、この模型では何も変わりません。`,
					),
				]);
				const model: Model = { player: 1, code, plan, per, doubts };
				const told =
					plan.kind === "both"
						? `${says}\n\n仕組みの模型を作りました。人が出る場面が見たいときは、そう頼んでください。`
						: says;
				const key = crypto.randomUUID();
				const open = await server
					.keep({ revision, request, says: told, model, key })
					.catch((error: unknown) => {
						program.close();
						throw error;
					});
				void improve(open, request, model, program);
				return done(open, told);
			} finally {
				set({ step: undefined });
			}
		},
		/** The words that were there before what did not come, if there were any. */
		said: () => state.plan?.says,
		/** Shows the better picture in place of the one that is there, and gives what is to be said of it. */
		async take(session: Pick<Session, "ask">) {
			const { better } = state;
			// (Somebody may have gone back to another model since.)
			if (!better || better.of !== room.now().version) return;
			const says = "絵を見やすくしました。計算は同じです。";
			const drop = room.carry();
			const taken = await session.ask(says, {}, async ({ revision }) =>
				done(await server.keep({ revision, says, model: better.model }), says),
			);
			drop();
			if (!taken) return;
			set({ better: undefined });
			return says;
		},
		close() {
			quit();
			listeners.clear();
		},
	};
}
export type Maker = ReturnType<typeof createMaker>;
