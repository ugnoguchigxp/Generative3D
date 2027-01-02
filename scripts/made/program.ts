/** In the page: runs a model in its cage, and tries it before anybody sees it. */
import { z } from "zod";
import { type Asks, caged, cagePath, scalesFor } from "./cage";
import {
	type Checked,
	checkedForm,
	describedForm,
	firstValues,
	foundForm,
	type Moment,
	momentForm,
	type Per,
	type Values,
	written,
} from "./forms";
import { openScene } from "./player";

/** What is wrong with a program, in the words of the machine: for whoever wrote it. */
export class ProgramError extends Error {
	override name = "ProgramError";
}
/** Milliseconds for the frame itself to come. */
const COMES = 10_000;
/** Letters of what is told of one fault. */
const WORDS = 600;
const readBy = <T>(form: z.ZodType<T>, it: unknown, what: string): T => {
	const read = form.safeParse(it);
	if (read.success) return read.data;
	throw new ProgramError(
		`${what} has not the form it should have: ${z.prettifyError(read.error).slice(0, WORDS)}`,
	);
};
const words = z.string().transform((it) => it.slice(0, WORDS));
const told = z.object({
	ready: z.boolean().optional(),
	ended: words.optional(),
	id: z.union([z.int(), z.string()]).optional(),
	error: words.optional(),
	answer: z.unknown().optional(),
});

/** Starts a program. All of it goes with `close`, and it fails whatever is asked of it once it has ended. */
export async function openProgram(code: string, signal?: AbortSignal) {
	signal?.throwIfAborted();
	const frame = document.createElement("iframe");
	frame.setAttribute("sandbox", "allow-scripts");
	frame.src = cagePath;
	frame.title = "模型の計算";
	frame.tabIndex = -1;
	frame.ariaHidden = "true";
	// (One that is not displayed at all may be slowed down.)
	frame.style.cssText =
		"position:fixed;left:0;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
	type Wait = ReturnType<typeof Promise.withResolvers<unknown>>;
	const waits = new Map<number | string, Wait>();
	let ended: Error | undefined;
	let asked = 0;
	const wait = (id: number | string) => {
		const one = Promise.withResolvers<unknown>();
		if (ended) one.reject(ended);
		else waits.set(id, one);
		return one.promise;
	};
	function end(why: Error) {
		ended ??= why;
		for (const one of waits.values()) one.reject(ended);
		waits.clear();
	}
	function hear({ source, data }: MessageEvent) {
		if (source !== frame.contentWindow) return;
		const it = told.safeParse(data).data;
		if (!it) return;
		if (it.ended !== undefined) return end(new ProgramError(it.ended));
		const id = it.ready ? "ready" : it.id;
		if (id === undefined) return;
		const one = waits.get(id);
		waits.delete(id);
		if (it.error !== undefined) one?.reject(new ProgramError(it.error));
		else one?.resolve(it.answer);
	}
	function close() {
		end(new Error("The program was closed"));
		clearTimeout(late);
		window.removeEventListener("message", hear);
		signal?.removeEventListener("abort", close);
		frame.remove();
	}
	const send = (it: object) => frame.contentWindow?.postMessage(it, "*");
	const ask = <K extends keyof Asks>(what: K, more: Asks[K]["asked"]) => {
		const id = ++asked;
		const answer = wait(id);
		if (!ended) send({ id, ask: what, ...more });
		return answer as Promise<Asks[K]["answer"]>;
	};
	const late = setTimeout(
		() => end(new Error("The frame for a program did not come")),
		COMES,
	);
	window.addEventListener("message", hear);
	signal?.addEventListener("abort", close);
	try {
		const ready = wait("ready");
		document.body.append(frame);
		await ready;
		clearTimeout(late);
		const runs = wait("run");
		send(caged(code));
		await runs;
		const described = readBy(
			describedForm,
			await ask("describe", {}),
			"what the module exports",
		);
		return {
			code,
			described,
			ask,
			async moments(
				views: { values: Values; t: number }[],
				per: Per,
			): Promise<Moment[]> {
				const all = await ask("moments", { views, per });
				return readBy(
					z.array(momentForm).length(views.length),
					all,
					"what solve or things gives",
				);
			},
			close,
		};
	} catch (error) {
		close();
		throw error;
	}
}
export type Program = Awaited<ReturnType<typeof openProgram>>;

export type Tried = {
	faults: string[];
	/** There if it runs; it is to be closed. */
	program?: Program;
	per: Per;
} & Omit<Checked, "faults">;
/** Runs a program and looks for what a machine can find wrong with it. `was`: the scales that stay as they were. */
export async function tried(
	code: string,
	was?: Per,
	signal?: AbortSignal,
): Promise<Tried> {
	const none = { per: {}, idle: [], held: [], broken: [] };
	let program: Program;
	try {
		program = await openProgram(code, signal);
	} catch (error) {
		if (!(error instanceof ProgramError)) throw error;
		return { ...none, faults: [error.message] };
	}
	const { described } = program;
	let per: Per = {};
	try {
		const found = await program.ask("search", {});
		per = scalesFor(described, readBy(foundForm, found, "the sums"), was);
		const checked = readBy(
			checkedForm,
			await program.ask("check", { per }),
			"what was tried",
		);
		const values = firstValues(described);
		const seen = openScene(described, per);
		try {
			for (const moment of await program.moments(
				[...described.looks, 0].map((t) => ({ values, t })),
				per,
			))
				seen.show(moment);
		} catch (error) {
			throw error instanceof ProgramError
				? error
				: new ProgramError(
						`it cannot be drawn: ${error instanceof Error ? error.message : error}`,
					);
		} finally {
			seen.close();
		}
		return { ...checked, program, per };
	} catch (error) {
		program.close();
		if (!(error instanceof ProgramError)) throw error;
		return { ...none, faults: [error.message] };
	}
}

/** Its quantities at the first values, and at both ends of each param: for whoever is to look whether they can be so. */
export async function numbersOf(
	program: Program,
	per: Per,
	/** At which times: much is only there after a while. One that is drawn anew is to be compared at the same. */
	looks: readonly number[] = program.described.looks,
) {
	const { params, quantities } = program.described;
	const first = firstValues(program.described);
	const views = [
		{ said: "始めの値", values: first },
		...Object.entries(params).flatMap(([name, it]) =>
			("of" in it
				? it.of
				: [it.min, it.max].map((value) => ({
						value,
						label: `${value}${it.unit}`,
					}))
			).map(({ value, label }) => ({
				said: `${it.label}＝${label}`,
				values: { ...first, [name]: value },
			})),
		),
	];
	const all = await program.moments(
		views.flatMap(({ values }) => looks.map((t) => ({ values, t }))),
		per,
	);
	return views
		.map(({ said }, i) => {
			const its = all.slice(i * looks.length, (i + 1) * looks.length);
			const read = Object.entries(quantities).map(([key, it]) => {
				const told = its.map(({ q }) => written(it, q[key] ?? Number.NaN));
				return `${it.label} ${told.filter((one, i) => one !== told[i - 1]).join("→")}`;
			});
			return `${said}：${read.join("、")}`;
		})
		.join("\n");
}
