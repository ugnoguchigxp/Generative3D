import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { VersionList } from "@shared/schemas/works";
import { messageOf } from "../../api";
import { useEditor, useEditing } from "../editor/context";
import { versionsOf, versionOf } from "../works/server";
import { earlier, type Talk } from "./talk";

type Version = VersionList["versions"][number];

/** Display numbers follow creation order even when tree order changes. */
export function treeOf(versions: Version[], head: number, shown: number) {
	const ordered = versions.toSorted((a, b) => a.id - b.id);
	const children = Map.groupBy(ordered, (it) => it.parent);
	const scripts = ordered.filter((row) => row.kind === "script");
	const numbers = new Map(scripts.map(({ id }, index) => [id, index + 1]));
	const rows: { item: Version; depth: number; minor: boolean }[] = [];
	const pending = (children.get(null) ?? [])
		.map((item) => ({ item, depth: 0 }))
		.reverse();
	while (pending.length) {
		const { item, depth } = pending.pop()!;
		const next = children.get(item.id) ?? [];
		const visible =
			item.kind !== "empty" || item.id === head || !!item.asked.length;
		const sibling = (children.get(item.parent)?.length ?? 0) > 1;
		if (visible) {
			const minor =
				item.kind === "script" &&
				item.by === "person" &&
				!item.asked.length &&
				numbers.get(item.id) !== 1 &&
				item.id !== head &&
				item.id !== shown &&
				!sibling &&
				next.length === 1;
			rows.push({ item, depth, minor });
		}
		for (let i = next.length - 1; i >= 0; i--)
			pending.push({ item: next[i]!, depth: depth + (visible ? 1 : 0) });
	}
	return { rows, scripts, numbers, choices: children.get(head) ?? [] };
}

export type Revisions = ReturnType<typeof useRevisions>;
export function useRevisions(talk: Talk, initial?: VersionList) {
	const { session, host } = useEditor();
	const { saved, preview, doing } = useEditing();
	const { id, revision, version } = saved;
	const shown = preview?.version ?? version;
	const [panel, setPanel] = useState<"history" | "redo" | "script">();
	const [writing, write] = useState(false);
	const [loading, load] = useState(false);
	const [issue, fail] = useState<string>();
	const pending = useRef<AbortController | null>(null);
	useEffect(() => () => pending.current?.abort(), []);
	const query = useQuery({
		queryKey: ["chat-versions", id, revision],
		queryFn: () => versionsOf(id),
		initialData: initial?.revision === revision ? initial : undefined,
		gcTime: 0,
		staleTime: Infinity,
	});
	const data = query.data;
	const matches =
		data?.revision === undefined ||
		(data.head === version && data.revision === revision);
	// A history response can arrive while a request is still saving. Apply it once the session is idle.
	const applied = useRef<VersionList | undefined>(undefined);
	useEffect(() => {
		if (!data || doing !== "nothing" || data === applied.current) return;
		if (!matches) {
			void session.look();
			return;
		}
		applied.current = data;
		talk.recall(data);
	}, [data, matches, doing, session, talk]);
	const tree = useMemo(
		() => treeOf(data?.versions ?? [], version, shown),
		[data, version, shown],
	);
	const lines = useMemo(
		() =>
			preview
				? data
					? earlier({ ...data, head: preview.version })
					: []
				: undefined,
		[data, preview],
	);
	const locked = doing !== "nothing" || loading;
	function stopLoading() {
		pending.current?.abort();
		pending.current = null;
		load(false);
	}
	function cancel() {
		stopLoading();
		write(false);
		fail(undefined);
		host.stop();
		session.preview();
		host.to(0);
	}
	async function view(target: number, branch = false) {
		pending.current?.abort();
		const controller = new AbortController();
		pending.current = controller;
		fail(undefined);
		load(true);
		host.stop();
		try {
			const script = await versionOf(id, target, controller.signal);
			if (controller.signal.aborted) return;
			session.preview(script);
			host.to(0);
			write(branch);
			setPanel(undefined);
		} catch (error) {
			if (!controller.signal.aborted) fail(messageOf(error));
		} finally {
			if (pending.current === controller) {
				pending.current = null;
				load(false);
			}
		}
	}
	async function choose(target: number | "before" | "after") {
		fail(undefined);
		if (await talk.goTo(target)) {
			write(false);
			setPanel(undefined);
		} else fail(session.now().told?.text ?? "版を切り替えられませんでした。");
	}
	function redo() {
		if (!data || !matches || tree.choices.length > 1) setPanel("redo");
		else void choose("after");
	}
	function history() {
		fail(undefined);
		setPanel("history");
		void query.refetch();
	}
	return {
		...tree,
		shown,
		lines,
		locked,
		issue,
		fail,
		loading,
		writing,
		write,
		cancel,
		stopLoading,
		view,
		choose,
		redo,
		history,
		panel,
		setPanel,
		error: query.error,
		ready: !!data && matches,
		refresh: query.refetch,
	};
}
