/**
 * Where the programs that an AI has written run: a worker, in a frame that has no address of its own, and from which
 * nothing gets out but what the worker says. The policy and the sandbox are the wall. What is taken away inside is not:
 * it is only for a model that wants the time or chance to fail where that is seen.
 *
 * Nobody but the worker reads the program. It is never given to Bun, not even to be bundled: a macro would run then.
 */
import type { Checked, Described, Per, Values } from "./forms";

export const cagePath = "/made/cage";
export const cagePolicy =
	"sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; frame-ancestors 'self'";

/** Milliseconds without a sign of life, and for one answer, after which a worker is ended. */
const [SILENT, LONGEST] = [1500, 12_000];
/** Takes one program after the other, runs it, and hands on what is said. */
export const cagePage = `<!doctype html><meta charset="utf-8"><script>
let worker, timer, heard, waits = new Map();
const tell = (it) => parent.postMessage(it, "*");
function end(why) { worker?.terminate(); worker = undefined; clearInterval(timer); if (why) tell({ ended: why }); }
onmessage = ({ data, source }) => {
	if (source !== parent) return;
	if (data.run === undefined) { waits.set(data.id, performance.now()); worker ? worker.postMessage(data) : tell({ ended: "gone" }); return; }
	end();
	waits = new Map([["run", performance.now()]]);
	heard = performance.now();
	worker = new Worker(URL.createObjectURL(new Blob([data.run], { type: "text/javascript" })));
	worker.onmessage = ({ data }) => { heard = performance.now(); if (data.beat) return; waits.delete(data.id); tell(data); };
	worker.onerror = (e) => { e.preventDefault(); end("error: " + e.message + " (line " + Math.max(1, e.lineno - data.before) + ")"); };
	let last = performance.now();
	timer = setInterval(() => {
		const now = performance.now(), slept = now - last - 100;
		last = now;
		// (Neither a machine that slept nor a page that nobody looks at is the fault of the program.)
		if (slept > 400) { heard += slept; for (const [id, from] of waits) waits.set(id, from + slept); return; }
		if (now - heard > ${SILENT}) end("it never ends: a loop without a way out, or far too much to reckon");
		else if ([...waits.values()].some((from) => now - from > ${LONGEST})) end("it takes too long");
	}, 100);
};
tell({ ready: true });
</script>`;

type Told = { [name: string]: unknown } & {
	solve(v: Values, t: number): { q: Record<string, number>; s?: unknown };
	things(
		r: unknown,
		t: number,
		scaled: (name: string, x: number) => number,
	): { caption?: string; things: unknown[] };
};
/** What can be asked of the worker, and what it answers. */
export type Asks = {
	describe: { asked: object; answer: unknown };
	/** The largest of what each scale draws: at the first values, and at all that were tried. */
	search: { asked: object; answer: { first: Per; top: Per; tried: number } };
	moments: {
		asked: { views: { values: Values; t: number }[]; per: Per };
		answer: unknown[];
	};
	/** What is wrong with it, in words for whoever wrote it, and which of its claims came true and which did not. */
	check: { asked: { per: Per }; answer: Checked };
};

/**
 * Runs in the worker, after the program, and is handed what that has defined. It is sent there as text: it may use
 * nothing from around it.
 */
function host(it: Told) {
	const say = postMessage.bind(globalThis);
	setInterval(() => say({ beat: true }), 100);
	const told = it as unknown as Omit<Described, "claims"> & {
		claims?: Partial<Described["claims"][number]>[];
	};
	const first = () =>
		Object.fromEntries(
			Object.entries(told.params).map(([name, { initial }]) => [name, initial]),
		);
	const same = (a: unknown, b: unknown) =>
		JSON.stringify(a) === JSON.stringify(b);
	function solved(values: Values, t: number) {
		const r = it.solve(Object.freeze({ ...values }), t);
		for (const name of Object.keys(told.quantities))
			if (!Number.isFinite(r?.q?.[name]))
				throw new Error(
					`solve gives ${r?.q?.[name]} for ${name} at t=${t} and ${JSON.stringify(values)}`,
				);
		return r;
	}
	function moment(values: Values, t: number, per: Per) {
		const r = solved(values, t);
		const { q } = r;
		const { caption = "", things } = it.things(r, t, (name, x) => {
			const by = per[name];
			if (by === undefined) throw new Error(`there is no scale ${name}`);
			return x * by;
		});
		return { q, caption, things };
	}
	/** Each value of each param, and each two of them together: what is largest is often between the ends. */
	function* tries(two = true) {
		const from = first();
		const steps = Object.entries(told.params).map(
			([name, param]) =>
				[
					name,
					"of" in param
						? param.of.map(({ value }) => value)
						: Array.from(
								{ length: 9 },
								(_, i) => param.min + ((param.max - param.min) * i) / 8,
							),
				] as const,
		);
		for (const [i, [a, some]] of steps.entries()) {
			for (const x of some) yield { ...from, [a]: x };
			if (!two) continue;
			for (const [b, others] of steps.slice(i + 1))
				for (const x of some)
					for (const y of others) yield { ...from, [a]: x, [b]: y };
		}
	}
	const times = (count: number) =>
		Array.from({ length: count }, (_, i) => (told.long * i) / (count - 1));

	const does = {
		describe: () => {
			const {
				params,
				quantities,
				scales,
				assumes,
				camera,
				long,
				looks,
				claims,
			} = told;
			for (const name of ["solve", "things"])
				if (typeof it[name] !== "function")
					throw new Error(`there is no function ${name}`);
			return {
				params,
				quantities,
				scales,
				assumes,
				camera,
				long,
				looks,
				claims,
			};
		},
		search() {
			let tried = 0;
			// (A scale that no quantity has is as large as what things asks it for.)
			const had = new Set(Object.values(told.quantities).map((q) => q.scale));
			const loose = Object.keys(told.scales).filter((name) => !had.has(name));
			const largest = (all: Iterable<Values>, at: number[], drawn = false) => {
				const found: Record<string, number> = {};
				const asked = (name: string, x: number) => {
					const scale = told.scales[name];
					if (!scale) throw new Error(`there is no scale ${name}`);
					if (Number.isFinite(x))
						found[name] = Math.max(found[name] ?? 0, Math.abs(x));
					return Math.sign(x) * scale.reach;
				};
				for (const values of all)
					for (const t of at) {
						const r = solved(values, t);
						const { q } = r;
						tried++;
						if (drawn) {
							it.things(r, t, asked);
							continue;
						}
						for (const [name, { scale }] of Object.entries(told.quantities))
							if (scale)
								found[scale] = Math.max(found[scale] ?? 0, Math.abs(q[name]!));
					}
				return found;
			};
			const own = (all: Record<string, number>) =>
				Object.fromEntries(
					loose.flatMap((name) => (all[name] ? [[name, all[name]!]] : [])),
				);
			const alone = loose.length > 0;
			return {
				first: {
					...largest([first()], times(24)),
					...(alone && own(largest([first()], times(24), true))),
				},
				top: {
					...largest(tries(), times(5)),
					...(alone && own(largest(tries(false), times(5), true))),
				},
				tried,
			};
		},
		moments: ({ views, per }: Asks["moments"]["asked"]) =>
			views.map(({ values, t }) => moment(values, t, per)),
		check({ per }: Asks["check"]["asked"]) {
			const faults: string[] = [];
			const at = [...told.looks, 0, told.long / 3];
			const here = first();
			const once = at.map((t) => moment(here, t, per));
			// (Backward, and with other values in between: a model must not remember.)
			const others = [...tries()];
			const again = at
				.map((t, i) => {
					moment(others[(i * 7) % others.length]!, t, per);
					return moment(here, at[at.length - 1 - i]!, per);
				})
				.reverse();
			if (!same(once, again))
				faults.push(
					"the same values and t do not give the same picture: solve and things must keep nothing from call to call",
				);
			const seen = ({ q, things }: ReturnType<typeof moment>) => [
				q,
				things.map((one) => ({ ...(one as object), color: 0, text: 0 })),
			];
			// (What one of them does is sometimes only seen where another is not as at first.)
			const claims = told.claims ?? [];
			const grounds = [
				here,
				...claims.flatMap(({ set, against }) =>
					[set, against].map((some) => ({ ...here, ...some })),
				),
				...Object.entries(told.params).flatMap(([name, param]) =>
					("of" in param
						? param.of.map(({ value }) => value)
						: [param.min, param.max]
					).map((x) => ({ ...here, [name]: x })),
				),
			];
			const idle = Object.entries(told.params).flatMap(([name, param]) => {
				const all =
					"of" in param
						? param.of.map(({ value }) => value)
						: [param.min, param.max];
				const moves = grounds.some((ground) =>
					at.some((t) => {
						const was = seen(moment(ground, t, per));
						return all.some(
							(x) => !same(seen(moment({ ...ground, [name]: x }, t, per)), was),
						);
					}),
				);
				return moves ? [] : [name];
			});
			const held: number[] = [];
			const broken: { of: number; why: string }[] = [];
			for (const claim of claims) {
				const { of = -1, set, against, quantity = "", way } = claim;
				const at = claim.at ?? told.looks[0]!;
				const [a, b] = [against, set].map(
					(some) => solved({ ...here, ...some }, at).q[quantity]!,
				) as [number, number];
				// (What a textbook holds to be the same is so but for a little.)
				const little = way === "same" ? 0.03 : 1e-6;
				const nearly =
					Math.abs(b - a) <= little * Math.max(Math.abs(a), Math.abs(b), 1e-9);
				const is = nearly ? "same" : b > a ? "up" : "down";
				if (is === way) held.push(of);
				else
					broken.push({
						of,
						why: `${quantity} was to go ${way} from ${JSON.stringify(against)} to ${JSON.stringify(set)} at t=${at}, and goes ${is} (${a} → ${b})`,
					});
			}
			return { faults, idle, held, broken };
		},
	};
	onmessage = ({ data }) => {
		const { id, ask, ...asked } = data as {
			id: number;
			ask: keyof typeof does;
		};
		try {
			say({ id, answer: does[ask](asked as never) });
		} catch (error) {
			say({
				id,
				error: error instanceof Error ? error.message : String(error),
			});
		}
	};
	say({ id: "run" });
}

const before = `"use strict";
{ let seed = 1; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
for (const name of ["Date", "performance", "fetch", "XMLHttpRequest", "WebSocket", "Worker", "importScripts"]) try { globalThis[name] = undefined; } catch {}
`;
const names =
	"params quantities scales assumes camera long looks claims solve things".split(
		" ",
	);
/** The text of the worker for a program, and how many lines come before it there. */
export const caged = (code: string) => ({
	run: `${before}${code.replace(/^export\s+(?=(?:const|let|var|function|class)\b)/gm, "")}
;(${host.toString()})({ ${names.map((it) => `${it}: typeof ${it} === "undefined" ? undefined : ${it}`).join(", ")} });`,
	before: before.split("\n").length - 1,
});

/** What the player draws a unit of each scale with, by what was found of it. A scale that was there before stays as it was. */
export function scalesFor(
	{ scales }: Pick<Described, "scales">,
	{ first, top }: { first: Per; top: Per },
	was: Per = {},
): Per {
	return Object.fromEntries(
		Object.entries(scales).map(([name, { reach, most }]) => {
			const largest = top[name] || first[name] || 1;
			return [
				name,
				was[name] ??
					Math.min(
						reach / (first[name] || largest),
						Math.max(most, reach) / Math.max(largest, first[name] ?? 0),
					),
			];
		}),
	);
}

const parts = "const { things, scales, camera, looks } = (() => {";
/** The program with its sums as they are, and what draws them written anew: in place of what was so written before. */
export const redrawnWith = (code: string, drawing: string) =>
	`${
		code.includes(parts)
			? code.slice(0, code.indexOf(parts)).trimEnd()
			: code.replace(
					/^(?:export\s+)?(const|let|var|function)\s+(things|scales|camera|looks)\b/gm,
					"$1 $2Before",
				)
	}
${parts}
${drawing.replace(/^export\s+(?=(?:const|let|var|function|class)\b)/gm, "")}
return { things, scales, camera, looks };
})();`;
