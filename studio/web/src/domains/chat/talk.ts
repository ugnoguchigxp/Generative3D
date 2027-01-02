/**
 * What is said in the chat about one work. A request goes to whoever writes, and what comes back is shown from where it
 * begins; what the show itself can do, it does at once. React has no part in it: the first request is sent before the
 * page is drawn.
 */

import { heard } from "@shared/play";
import type { VersionList } from "@shared/schemas/works";
import type { Editor } from "../editor/context";
import type { Maker } from "../made/maker";
import type { Room } from "../made/drawn/room";

export type Line = { version?: number } & (
	| { by: "person"; text: string }
	| { by: "ai"; text: string; without?: readonly string[] | undefined }
	/** The page itself. `again`: the request that nothing came of; `report`: all that is known of why. */
	| { by: "page"; text: string; again?: string; report?: string | undefined }
);
export type Talk = ReturnType<typeof createTalk>;
type Version = VersionList["versions"][number];

const polite =
	"(?:[、,\\s]*(?:ください|下さい|くれる|お願い|お願いします|ね))*";
const back = new RegExp(
	`^(?:やっぱり)?[、,\\s]*(?:(?:今の|さっきの|いまの)(?:直し|変更)?(?:を|は)?)?(?:(?:元|もと|一つ前|ひとつ前|1つ前)(?:に|へ)(?:戻して|もどして)|(?:取り消|とりけ)し(?:て)?)${polite}[。.!！?？〜…\\s]*$`,
);
/** Whether somebody wants to have it as it was, and says nothing else. */
export const undoes = (said: string) => back.test(said.trim());

/** What was said and done about a work before its page was come to, the oldest first. */
export function earlier({ head, versions }: VersionList) {
	const all = new Map(versions.map((it) => [it.id, it]));
	const lines: Line[] = [];
	const path: Version[] = [];
	for (
		let it = all.get(head);
		it;
		it = it.parent === null ? undefined : all.get(it.parent)
	) {
		path.push(it);
		all.delete(it.id);
	}
	for (const it of path.reverse()) {
		const group = told(it);
		if (it.kind === "script") {
			// An imported or manually saved script may have no message. Keep its own
			// button before any questions asked later about the same version.
			const answer =
				it.says || it.by === "ai"
					? group.find((line) => line.by !== "person")
					: undefined;
			if (answer) answer.version = it.id;
			else group.unshift({ by: "page", text: "", version: it.id });
		}
		lines.push(...group);
	}
	return lines;
}

/** Of a version what was done, and with it what was asked for: what led to a version says the same as that. */
function told({ by, says, asked }: Version): Line[] {
	const done: Line[] =
		says && !asked.some((one) => one.says === says)
			? [{ by: by === "ai" ? "ai" : "page", text: says }]
			: [];
	return [
		...done,
		...asked.flatMap(({ request, says, without }): Line[] => [
			{ by: "person", text: request },
			{ by: "ai", text: says, without },
		]),
	];
}

export function createTalk(
	{ session, host }: Pick<Editor, "session" | "host">,
	before: readonly Line[] = [],
	/** Whether what the AI has made is to be played at once. */
	autoplays = () => false,
	/** What makes models, and where they are shown. */
	made?: {
		maker: Pick<Maker, "ask" | "said">;
		room: Pick<Room, "obey">;
	},
) {
	let lines = before;
	// The stage can switch branches before their history arrives, or while it is offline.
	let revision = session.now().saved.revision;
	const empty: readonly Line[] = [];
	const current = () =>
		revision === session.now().saved.revision ? lines : empty;
	const listeners = new Set<() => void>();
	function replace(next: readonly Line[]) {
		revision = session.now().saved.revision;
		lines = next;
		for (const listener of listeners) listener();
	}
	function add(line: Line) {
		replace([...current(), line]);
	}
	let notice: Line | undefined;
	let justAnswered:
		{ revision: number; request: string; says: string } | undefined;
	/** Shows the work from where the first of what is new in it begins. */
	function show() {
		const { times } = host.now();
		const begins = session
			.now()
			.changed.flatMap((id) => times.get(id)?.from ?? []);
		if (begins.length) host.to(Math.min(...begins));
	}
	async function goTo(to: "before" | "after" | number) {
		const gone = await session.goTo(to);
		const { told } = session.now();
		const done =
			to === "before"
				? "一つ前に戻しました。"
				: to === "after"
					? "やり直しました。"
					: "選んだ版に切り替えました。";
		const not = "サーバーにつながらず、できませんでした。";
		notice = {
			by: "page",
			text: told?.text ?? (gone ? done : not),
			...(told?.report && { report: told.report }),
		};
		if (gone) {
			justAnswered = undefined;
			replace([notice]);
			if (typeof to === "number") host.to(0);
			else show();
		} else add(notice);
		return gone;
	}
	return {
		now: current,
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		goTo,
		recall(history: VersionList) {
			const saved = session.now().saved;
			if (history.head !== saved.version || history.revision !== saved.revision)
				return;
			// Keep an in-flight request and an answer whose conversation has not arrived yet.
			if (session.now().doing !== "nothing") return;
			const last = justAnswered;
			if (last?.revision === saved.revision) {
				const head = history.versions.find((row) => row.id === history.head);
				if (
					!head?.asked.some(
						(it) => it.request === last.request && it.says === last.says,
					)
				)
					return;
			}
			justAnswered = undefined;
			if (revision !== saved.revision) notice = undefined;
			const restored = earlier(history);
			if (notice) restored.push(notice);
			replace(restored);
		},
		async branch(
			request: string,
			baseVersion: number,
			key: string,
			path: readonly Line[],
		) {
			notice = undefined;
			const done = await session.ask(request, { baseVersion, key });
			if (done?.branchVersion !== undefined) {
				const { saved, told } = session.now();
				if (done.branchVersion === saved.version) {
					if (told)
						replace([
							...path,
							{ by: "person", text: request },
							{
								by: "ai",
								text: told.text,
								without: told.without,
								version: done.branchVersion,
							},
						]);
					show();
					if (autoplays()) host.play();
				}
			}
			return done?.branchVersion;
		},
		/** Says what was done to the work that nobody asked for in words. */
		tell: (text: string) => add({ by: "ai", text }),
		async send(said: string) {
			notice = undefined;
			add({ by: "person", text: said });
			if (undoes(said)) {
				await goTo("before");
				return;
			}
			const order = heard(said);
			if (order) {
				const shows = made && session.now().saved.model ? made.room : host;
				if (!shows.obey(order))
					add({ by: "page", text: "今の場面では、それはできません。" });
				return;
			}
			const { version } = session.now().saved;
			const requested = current();
			const done = await session.ask(said, {}, made?.maker.ask);
			const { told } = session.now();
			if (!done || !told) {
				// (The answer in words was there before the model, and stays.)
				const says = made?.maker.said();
				if (says) add({ by: "ai", text: says });
				notice = {
					by: "page",
					text: told?.text ?? "今は頼めません。少し待ってください。",
					again: said,
					...(told?.report && { report: told.report }),
				};
				return add(notice);
			}
			const { saved } = session.now();
			const changed = saved.version !== version;
			const { title, cast, scenes } = saved.work;
			const script =
				changed && !saved.model && (title || cast.length || scenes.length);
			justAnswered = {
				revision: saved.revision,
				request: said,
				says: told.text,
			};
			replace([
				...requested,
				{
					by: "ai",
					text: told.text,
					without: told.without,
					...(script && { version: saved.version }),
				},
			]);
			show();
			// (An answer in words leaves the work as it was.)
			if (!saved.model && autoplays() && changed) host.play();
			// Only a saved answer with no new version needs a history refresh.
			if (!changed) return "answered" as const;
		},
	};
}
