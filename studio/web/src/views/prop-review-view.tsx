import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Box, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { propReview, type ReviewItem } from "@shared/schemas/prop-review";
import { checkStatus, client, messageOf, read } from "../api";
import { StudioHeader } from "../components/studio-header";

const api = client["prop-review"];
const queryKey = ["prop-review"];
const normalized = (value: string) =>
	value.normalize("NFKC").trim().toLowerCase();

function PropDetail({
	item,
	close,
	choice,
}: {
	item: ReviewItem;
	close: () => void;
	choice: React.ReactNode;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const preview = useRef<HTMLDivElement>(null);
	const [state, setState] = useState<"opening" | "ready" | "failed">("opening");
	useEffect(() => {
		dialog.current!.showModal();
		const controller = new AbortController();
		const { signal } = controller;
		async function open() {
			const [{ showProp }, response] = await Promise.all([
				import("../domains/stage/drawn/prop-review"),
				api[":file"][":hash"].$get(
					{ param: { file: item.file, hash: item.hash } },
					{ init: { signal } },
				),
			]);
			await checkStatus(response);
			const data = await response.arrayBuffer();
			if (signal.aborted) return;
			await showProp(preview.current!, data, signal);
			if (!signal.aborted) setState("ready");
		}
		open().catch(() => {
			if (!signal.aborted) setState("failed");
		});
		return () => controller.abort();
	}, [item.file, item.hash]);
	return (
		<dialog
			ref={dialog}
			aria-label={item.label}
			onCancel={close}
			className="m-auto max-h-[92dvh] w-[min(94vw,44rem)] rounded-xl border border-border bg-surface text-ink backdrop:bg-black/70"
		>
			<header className="flex items-center justify-between gap-4 px-5 py-3">
				<h2 className="text-lg">{item.label}</h2>
				<button
					type="button"
					aria-label="閉じる"
					onClick={close}
					className="p-1"
				>
					<X size={21} />
				</button>
			</header>
			<div className="review-picture relative h-[min(46vh,26rem)]">
				{state !== "ready" && item.image && (
					<img
						alt={item.label}
						src={item.image}
						className="absolute size-full object-contain"
					/>
				)}
				<div ref={preview} className="absolute inset-0 overflow-hidden" />
			</div>
			<div className="space-y-3 p-5">
				<p className="text-xs text-muted">
					{state === "ready"
						? "ドラッグで回転 ・ ホイールやピンチで拡大"
						: state === "opening"
							? "3Dを読み込み中…"
							: "3Dを表示できませんでした。"}
				</p>
				<p className="leading-relaxed">{item.description}</p>
				<p className="text-xs text-muted">
					{item.file}　{item.triangles.toLocaleString()} 三角形
				</p>
				{item.partial && (
					<p className="text-chosen">
						同じ小道具の別のモデルが使われているため、まとめて保護しています。
					</p>
				)}
				{item.replacement && (
					<div className="flex items-center gap-3 rounded-md bg-raised p-2">
						{item.replacement.image && (
							<img
								src={item.replacement.image}
								alt="再生時のモデル"
								width={104}
							/>
						)}
						<div>
							再生時のモデル
							<p className="break-all text-xs text-muted">
								{item.replacement.file}
							</p>
						</div>
					</div>
				)}
				<div className="flex items-center justify-between border-t border-border pt-3">
					{choice}
					<button
						type="button"
						className="rounded-md bg-raised px-5 py-2"
						onClick={close}
					>
						一覧に戻る
					</button>
				</div>
			</div>
		</dialog>
	);
}

export function PropReviewView() {
	const cache = useQueryClient();
	const list = useQuery({
		queryKey,
		queryFn: async () => read(await api.$get(), propReview),
		retry: false,
	});
	const save = useMutation({
		mutationFn: async ({
			file,
			hash,
			checked,
		}: {
			file: string;
			hash: string;
			checked: boolean;
		}) => checkStatus(await api.$put({ json: { file, hash, checked } })),
		onSuccess: (_, change) => {
			cache.setQueryData(queryKey, (data: typeof list.data) => {
				if (!data) return data;
				const next = new Set(data.checked);
				if (change.checked) next.add(change.file);
				else next.delete(change.file);
				return { ...data, checked: [...next] };
			});
		},
	});
	const [detail, setDetail] = useState<ReviewItem>();
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState("全件");
	const { items, checked } = list.data ?? {
		items: [],
		checked: [] as string[],
	};
	const selected = new Set(checked);
	const filters = [
		["全件", items.length],
		["チェック済み", checked.length],
		["使用中のため保護", items.filter((item) => item.partial).length],
	] as const;
	const words = normalized(search).split(/\s+/);
	const visible = items.filter((item) => {
		if (filter === "チェック済み" && !selected.has(item.file)) return false;
		if (filter === "使用中のため保護" && !item.partial) return false;
		const text = normalized(
			[item.label, item.description, item.file, ...(item.episodes ?? [])].join(
				" ",
			),
		);
		return words.every((word) => text.includes(word));
	});
	const choice = (item: ReviewItem) =>
		item.partial ? (
			<span className="flex min-h-10 items-center text-xs text-chosen">
				{item.episodes?.length
					? item.episodes.map((title) => `『${title}』`).join("、")
					: "削除対象外"}
			</span>
		) : (
			<label className="flex min-h-10 cursor-pointer items-center gap-2 font-medium">
				<input
					type="checkbox"
					className="size-5"
					checked={selected.has(item.file)}
					aria-label={`${item.label}（${item.file}）を削除候補にする`}
					disabled={save.isPending}
					onChange={(e) =>
						save.mutate({
							file: item.file,
							hash: item.hash,
							checked: e.target.checked,
						})
					}
				/>
				削除候補
			</label>
		);
	const status = (
		<span role="status" className={save.isError ? "text-wrong" : "text-muted"}>
			{save.isError
				? `未保存　${messageOf(save.error)}`
				: save.isPending
					? "保存中…"
					: save.isSuccess
						? "保存済み"
						: "自動保存"}
		</span>
	);
	return (
		<main className="studio-menu review">
			<StudioHeader title="舞台小道具の整理">
				<Link to="/parts">部品図鑑</Link>
			</StudioHeader>
			<p className="mt-5 leading-relaxed">
				削除を検討したいモデルにチェックを入れてください。画像を押すと回して確認できます。
				<strong className="font-medium text-chosen">
					選択だけでは削除されません。
				</strong>
			</p>
			{list.isPending && <p className="mt-6">一覧を読み込み中…</p>}
			{list.error && (
				<p role="alert" className="mt-6 text-wrong">
					{messageOf(list.error)}
				</p>
			)}
			{list.data && (
				<>
					<div className="sticky top-14 z-[5] mb-4 flex flex-wrap items-center gap-3 border-b border-border bg-page py-4">
						<label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 sm:max-w-xs">
							<Search size={16} className="shrink-0 text-muted" />
							<input
								type="search"
								aria-label="小道具を検索"
								className="min-w-0 flex-1"
								placeholder="名前・説明・ファイル名"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
							/>
						</label>
						<div className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
							{filters.map(([name, count]) => (
								<button
									key={name}
									type="button"
									aria-pressed={filter === name}
									onClick={() => setFilter(name)}
									className="rounded-md px-2 py-2 text-xs text-muted hover:bg-raised aria-pressed:bg-raised aria-pressed:text-ink sm:px-3 sm:text-sm"
								>
									{name}{" "}
									<span className="tabular-nums text-chosen">{count}</span>
								</button>
							))}
						</div>
						<div className="ml-auto text-xs">{status}</div>
					</div>
					{!visible.length && (
						<p className="py-12 text-center text-muted">
							{filter === "チェック済み" && !checked.length
								? "チェックしたモデルはありません。"
								: "該当するモデルはありません。"}
						</p>
					)}
					<ul className="grid grid-cols-1 gap-4 pb-12 min-[530px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
						{visible.map((item) => (
							<li
								key={item.file}
								className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface has-checked:border-chosen has-checked:ring-1 has-checked:ring-chosen"
							>
								<button
									type="button"
									aria-label={`${item.label}（${item.file}）を3Dで見る`}
									onClick={() => setDetail(item)}
									className="review-picture group relative flex aspect-[3/2] w-full items-center justify-center overflow-hidden focus-visible:-outline-offset-2"
								>
									{item.image ? (
										<img
											src={item.image}
											alt={item.label}
											loading="lazy"
											className="size-full object-contain motion-safe:transition-transform group-hover:scale-105"
										/>
									) : (
										"3Dで確認"
									)}
									{item.partial && (
										<span className="absolute top-3 left-3 rounded bg-page/90 px-2 py-1 text-xs text-chosen">
											使用中のため保護
										</span>
									)}
									<span className="absolute right-3 bottom-3 flex items-center gap-1 rounded-md bg-page/80 px-2 py-1 text-xs">
										<Box size={14} />
										3D
									</span>
								</button>
								<div className="flex flex-1 flex-col gap-2 px-4 pt-3 pb-1">
									<h2 className="text-base">{item.label}</h2>
									<p className="line-clamp-2 text-xs leading-5 text-muted">
										{item.description}
									</p>
									<div className="mt-auto flex items-center justify-between gap-2 border-t border-border py-1">
										{choice(item)}
										<span
											className="max-w-[60%] truncate text-xs text-muted"
											title={item.file}
										>
											{item.file}
										</span>
									</div>
								</div>
							</li>
						))}
					</ul>
				</>
			)}
			{detail && (
				<PropDetail
					item={detail}
					close={() => setDetail(undefined)}
					choice={
						<div>
							{choice(detail)}
							{!detail.partial && status}
						</div>
					}
				/>
			)}
		</main>
	);
}
