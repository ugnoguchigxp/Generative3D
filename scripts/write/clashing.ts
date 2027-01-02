/** Has a work looked at for bodies that go through one another, as it is drawn: in a process of its own (../play/clashes/find.ts). */
import { join } from "node:path";
import type { Work } from "../../src/play";
import type { Clash } from "../play/clashes/look";

/** A work, and those of its scenes that are looked at. */
export type Looked = {
	work: Work;
	scenes: readonly string[];
	/** Only at these seconds and a few others: what is found then is there, and there may be more. */
	at?: readonly number[];
};
/** What goes through what in these scenes. Nothing, if it was not found out in time. */
export type Clashing = {
	(
		work: Work,
		scenes: readonly string[],
		signal?: AbortSignal,
	): Promise<Clash[] | undefined>;
	/** The same of several works that are much alike: that takes less time than one after the other. */
	each?: (
		all: readonly Looked[],
		signal?: AbortSignal,
	) => Promise<(Clash[] | undefined)[]>;
};

/** Milliseconds after which it is not waited for, and how often one scene is looked at, at the most. */
const LONGEST = 60_000;
const LOOKS = 24;
const FEW = 5;
/** So many processes look at several works at once. */
const ATONCE = 3;

type Looker = {
	/** What it answers; nothing, if it has ended. */
	ask(given: object): Promise<string | undefined>;
	end(): void;
};
/** A process that looks at one work after another (../play/clashes/find.ts). It ends by itself once nobody asks it any more, and keeps nobody waiting for that. */
function lookerIn(
	root: string,
	env: NodeJS.ProcessEnv,
	idle: Looker[],
): Looker {
	const run = Bun.spawn(
		// (Bun would read the files with secrets that lie where it runs, whatever `env` leaves out.)
		[
			process.execPath,
			"--no-env-file",
			join(root, "scripts/play/clashes/find.ts"),
		],
		{
			cwd: root,
			env,
			stdin: "pipe",
			stdout: "pipe",
			stderr: "ignore",
		},
	);
	const lines = linesOf(run.stdout);
	const own: Looker = {
		async ask(given) {
			try {
				run.ref();
				run.stdin.write(`${JSON.stringify(given)}\n`);
				await run.stdin.flush();
				const { value } = await lines.next();
				return value || undefined;
			} catch {
				return undefined;
			} finally {
				run.unref();
			}
		},
		end: () => run.kill("SIGKILL"),
	};
	void run.exited.then(() => {
		const at = idle.indexOf(own);
		if (at >= 0) idle.splice(at, 1);
	});
	return own;
}
async function* linesOf(stream: ReadableStream<Uint8Array>) {
	const read = new TextDecoder();
	let text = "";
	for await (const some of stream) {
		text += read.decode(some, { stream: true });
		const all = text.split("\n");
		text = all.pop()!;
		yield* all;
	}
	return undefined;
}

/** `root`: where the repository is. `env` is all that the process is told of where it runs. */
export const clashingIn = (
	root: string,
	{ env = process.env, longest = LONGEST } = {},
): Clashing => {
	/** Those that wait for the next question, with all who were in the last still there. */
	const idle: Looker[] = [];
	const start = () => lookerIn(root, env, idle);
	async function asked<T>(
		given: object,
		signal: AbortSignal | undefined,
	): Promise<T | undefined> {
		signal?.throwIfAborted();
		const by = idle.pop() ?? start();
		const ends = () => by.end();
		signal?.addEventListener("abort", ends);
		const late = setTimeout(ends, longest);
		const found = await by.ask(given);
		clearTimeout(late);
		signal?.removeEventListener("abort", ends);
		signal?.throwIfAborted();
		if (found === undefined) return undefined;
		idle.push(by);
		return JSON.parse(found) as T;
	}
	const looked = ({ work, scenes, at }: Looked) =>
		at ? { work, scenes, at, looks: FEW } : { work, scenes, looks: LOOKS };
	return Object.assign(
		(work: Work, scenes: readonly string[], signal?: AbortSignal) =>
			asked<Clash[]>(looked({ work, scenes }), signal),
		{
			async each(all: readonly Looked[], signal?: AbortSignal) {
				const found: (Clash[] | undefined)[] = all.map(() => undefined);
				let next = 0;
				// (Whoever is done with one takes the next: some take far longer, and one who has just come has to make everybody first.)
				const some = async () => {
					while (next < all.length) {
						const k = next++;
						found[k] = await asked<Clash[]>(looked(all[k]!), signal);
					}
				};
				await Promise.all(
					Array.from({ length: Math.min(ATONCE, all.length) }, some),
				);
				return found;
			},
		},
	);
};
