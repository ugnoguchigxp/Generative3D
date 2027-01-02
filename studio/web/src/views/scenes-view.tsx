import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
	episodeSceneCatalog,
	sceneCatalog,
	sceneNoteName,
	sceneSearchResult,
	type SceneCatalog,
	type SourceScene,
} from "@shared/schemas/scenes";
import { client, read } from "../api";
import { StudioHeader } from "../components/studio-header";
import { copyScene } from "../domains/works/server";
import { scenesRoute } from "../routes/scenes-route";

const sourceKey = ({ episode, scene }: SourceScene) => `${episode}#${scene}`;
const normalized = (text: string) =>
	text.normalize("NFKC").toLowerCase().trim();
const sourceURL = (source: SourceScene) =>
	`/episodes/${source.episode}?${new URLSearchParams(source.chapter ? { chapter: String(source.chapter) } : { scene: source.scene })}`;

function useEpisodeScenes() {
	return useQuery({
		queryKey: ["episode-scene-catalog"],
		queryFn: async ({ signal }) => {
			const response = await fetch("/assets/episode-scenes.json", { signal });
			if (!response.ok) throw Error("エピソードの場面を読み込めませんでした。");
			return episodeSceneCatalog.parse(await response.json());
		},
		staleTime: Infinity,
	});
}

function SourceFacts({ source }: { source: SourceScene }) {
	return (
		<dl>
			<div>
				<dt>舞台</dt>
				<dd>{source.stage}</dd>
			</div>
			<div>
				<dt>冒頭の演者</dt>
				<dd>
					{source.continues
						? "前の場面から引き継ぐ"
						: source.cast.join("、") || "なし"}
				</dd>
			</div>
		</dl>
	);
}

function ScenePreview({ entry }: { entry: SceneCatalog[number] }) {
	const search = scenesRoute.useSearch();
	const navigate = scenesRoute.useNavigate();
	const open = useNavigate();
	const source =
		entry.sources.find((item) => sourceKey(item) === search.source) ??
		entry.sources[0]!;
	const template = !entry.kind && search.view === "template";
	const copy = useMutation({
		mutationFn: () => copyScene(source.episode, source.scene),
		onSuccess: ({ id }) => open({ to: "/works/$id", params: { id } }),
	});
	const url = template
		? `/assets/explain/index.html#scene=${encodeURIComponent(entry.id)}`
		: sourceURL(source);
	return (
		<section className="scene-preview" aria-label={entry.title}>
			<header>
				<h2>{entry.title}</h2>
				<a
					href={`/api/scenes/notes/${encodeURIComponent(sceneNoteName(entry).slice("scenes/".length))}`}
					target="_blank"
					rel="noreferrer"
				>
					説明MD
				</a>
				{!entry.kind && (
					<nav aria-label="表示する内容">
						<Link
							to="/scenes"
							search={{ ...search, view: undefined }}
							aria-current={!template ? "true" : undefined}
						>
							出典場面
						</Link>
						<Link
							to="/scenes"
							search={{ ...search, view: "template" }}
							aria-current={template ? "true" : undefined}
						>
							テンプレート
						</Link>
					</nav>
				)}
			</header>
			{!template && (
				<div className="scene-context">
					<label>
						出典
						<select
							aria-label="出典"
							value={sourceKey(source)}
							onChange={(event) => {
								copy.reset();
								void navigate({
									search: { ...search, source: event.target.value },
								});
							}}
						>
							{entry.sources.map((item) => (
								<option key={sourceKey(item)} value={sourceKey(item)}>
									{item.work} ／ {item.title}
								</option>
							))}
						</select>
					</label>
					{entry.kind !== "film" && (
						<>
							<SourceFacts source={source} />
							<button
								type="button"
								onClick={() => copy.mutate()}
								disabled={copy.isPending}
							>
								台本として複製
							</button>
							{copy.isError && <p role="alert">複製を作れませんでした。</p>}
						</>
					)}
					{entry.kind === "film" && (
						<p>
							{source.work} ／ 第{source.chapter}章
						</p>
					)}
				</div>
			)}
			{source.available === false ? (
				<p className="scene-empty">この映像の試写を準備中です。</p>
			) : (
				<iframe
					key={url}
					src={url}
					title={template ? "テンプレートの3D表示" : "出典場面の3D試写"}
				/>
			)}
		</section>
	);
}

function Templates() {
	const [query, setQuery] = useState("");
	const [descriptionQuery, setDescriptionQuery] = useState("");
	const [kind, setKind] = useState("");
	const [episode, setEpisode] = useState("");
	const [limit, setLimit] = useState(40);
	const { template } = scenesRoute.useSearch();
	const { data: works } = useEpisodeScenes();
	const { data, error } = useQuery({
		queryKey: ["scene-catalog"],
		queryFn: async ({ signal }) => {
			const response = await fetch("/assets/scenes.json", { signal });
			if (!response.ok) throw Error("シーン図鑑を読み込めませんでした。");
			return sceneCatalog.parse(await response.json());
		},
		staleTime: Infinity,
	});
	const descriptions = useQuery({
		queryKey: ["scene-description-search", descriptionQuery],
		queryFn: async ({ signal }) =>
			read(
				await client.scenes.search.$get(
					{ query: { q: descriptionQuery } },
					{ init: { signal } },
				),
				sceneSearchResult,
			),
		enabled: !!descriptionQuery,
		retry: false,
	});
	const words = normalized(query);
	const matchesWork = (entry: SceneCatalog[number]) =>
		(!kind || (entry.kind ?? "approved") === kind) &&
		(!episode || entry.sources.some((source) => source.episode === episode));
	const literal = data?.filter((entry) => {
		const { title, item, sources } = entry;
		return (
			matchesWork(entry) &&
			normalized(
				[
					title,
					item,
					...sources.flatMap((source) => [
						source.work,
						source.title,
						...source.cast,
						source.stage,
					]),
				].join(" "),
			).includes(words)
		);
	});
	const byNote = new Map(data?.map((entry) => [sceneNoteName(entry), entry]));
	const notes = new Map(descriptions.data?.hits.map((hit) => [hit.name, hit]));
	const ranked = descriptions.data?.hits.flatMap(({ name }) => {
		const entry = byNote.get(name);
		return entry && matchesWork(entry) ? [entry] : [];
	});
	const found = data && descriptionQuery ? (ranked ?? []) : literal;
	const selected = data?.find(({ id }) => id === template);
	return (
		<>
			{error ? (
				<p role="alert">シーン図鑑を読み込めませんでした。</p>
			) : !found ? (
				<p role="status">シーンを読み込んでいます…</p>
			) : (
				<>
					{works && (
						<p className="scene-catalog-summary">
							{works.length}作品 · 出典
							{works.reduce((n, work) => n + work.scenes.length, 0)}件 ·
							テンプレート{data?.length}件
						</p>
					)}
					<div className="scene-catalog-layout">
						<aside aria-label="シーン一覧">
							<form
								onSubmit={(event) => {
									event.preventDefault();
									setDescriptionQuery(query.trim());
									setLimit(40);
								}}
							>
								<label>
									シーンを探す
									<input
										type="search"
										value={query}
										maxLength={300}
										onChange={(event) => {
											setQuery(event.target.value);
											setDescriptionQuery("");
											setLimit(40);
										}}
										placeholder="場面名、作品名、演者"
									/>
								</label>
								<button type="submit" disabled={!query.trim()}>
									説明から探す
								</button>
							</form>
							{descriptionQuery && descriptions.isFetching && (
								<p>説明を検索しています…</p>
							)}
							{descriptionQuery && descriptions.isError && (
								<p role="alert">説明を検索できませんでした。</p>
							)}
							{descriptionQuery && descriptions.data && (
								<p>
									{descriptions.data.mode === "hybrid"
										? "全文・ベクトル検索"
										: "全文検索"}
								</p>
							)}
							<label>
								種類
								<select
									value={kind}
									onChange={(event) => {
										setKind(event.target.value);
										setLimit(40);
									}}
								>
									<option value="">すべて</option>
									<option value="approved">無人の配置を登録済み</option>
									<option value="tale">台本の配置</option>
									<option value="film">映像の章</option>
								</select>
							</label>
							{works && (
								<label>
									作品
									<select
										value={episode}
										onChange={(event) => {
											setEpisode(event.target.value);
											setLimit(40);
										}}
									>
										<option value="">全作品</option>
										{works.map((work) => (
											<option key={work.episode} value={work.episode}>
												{work.title}
											</option>
										))}
									</select>
								</label>
							)}
							<p role="status">{found.length}件</p>
							<ul className="episode-scene-list">
								{found.slice(0, limit).map((entry) => {
									const { id, title, item, sources } = entry;
									const note = descriptionQuery
										? notes.get(sceneNoteName(entry))
										: undefined;
									return (
										<li key={id}>
											<Link
												to="/scenes"
												search={{
													template: id,
													source: episode
														? sourceKey(
																sources.find(
																	(source) => source.episode === episode,
																)!,
															)
														: undefined,
												}}
												aria-current={id === template ? "true" : undefined}
											>
												<strong>{note?.title ?? title}</strong>
												<span>
													{item} · {sources.length}場面
												</span>
												{note && <span>{note.use || note.about}</span>}
											</Link>
										</li>
									);
								})}
							</ul>
							{found.length > limit && (
								<button type="button" onClick={() => setLimit(limit + 40)}>
									さらに表示
								</button>
							)}
							{!found.length &&
								!descriptions.isFetching &&
								!descriptions.isError && <p>該当するシーンがありません。</p>}
						</aside>
						{selected ? (
							<ScenePreview entry={selected} />
						) : (
							<p className="scene-empty">
								{template
									? "このシーンは見つかりません。"
									: "一覧からシーンを選ぶと、出典の場面を3Dで確認できます。"}
							</p>
						)}
					</div>
				</>
			)}
		</>
	);
}

function Episodes() {
	const { episode, source } = scenesRoute.useSearch();
	const navigate = scenesRoute.useNavigate();
	const [query, setQuery] = useState("");
	const [state, setState] = useState("");
	const [limit, setLimit] = useState(40);
	const { data, error } = useEpisodeScenes();
	if (error)
		return <p role="alert">エピソードの場面を読み込めませんでした。</p>;
	if (!data) return <p role="status">エピソードを読み込んでいます…</p>;
	const work = data.find((entry) => entry.episode === episode);
	const showing = work ? [work] : data;
	const scenes = showing.flatMap((entry) => entry.scenes);
	const selected = scenes.find((scene) => sourceKey(scene) === source);
	const selectedWork = data.find(
		(entry) => entry.episode === selected?.episode,
	);
	const tales = data.filter(({ kind }) => kind === "tale");
	const films = data.filter(({ kind }) => kind === "film");
	const groups = [
		{ label: "台本", works: tales },
		{ label: "映像", works: films },
	];
	const count = (works: typeof data) =>
		works.reduce((sum, { scenes }) => sum + scenes.length, 0);
	const unindexed = films.filter(({ indexed }) => !indexed).length;
	const registered = tales
		.flatMap(({ scenes }) => scenes)
		.filter(({ status }) => status === "registered").length;
	const name = work?.kind === "film" ? "章" : work ? "場面" : "件";
	const words = normalized(query);
	const matches = scenes.filter(
		(scene) =>
			(!state || (scene.status ?? "unmapped") === state) &&
			normalized(
				[scene.work, scene.title, scene.stage, ...scene.cast].join(" "),
			).includes(words),
	);
	return (
		<>
			<p className="scene-catalog-summary">
				{data.length}作品 · 台本{tales.length}作 {count(tales)}場面 · 映像
				{films.length}作 {count(films)}章
				{unindexed > 0 && `（章の一覧が未作成 ${unindexed}作）`}
				{` · 再利用テンプレート登録済み ${registered}場面`}
			</p>
			<div className="scene-catalog-layout">
				<aside aria-label="エピソードの場面一覧">
					<label>
						作品
						<select
							aria-label="作品"
							value={work?.episode ?? ""}
							onChange={(event) => {
								setQuery("");
								setState("");
								setLimit(40);
								void navigate({
									search: {
										mode: "episodes",
										episode: event.target.value || undefined,
									},
								});
							}}
						>
							<option value="">全作品</option>
							{groups.map(({ label, works }) => (
								<optgroup key={label} label={label}>
									{works.map((entry) => (
										<option key={entry.episode} value={entry.episode}>
											{entry.title}
										</option>
									))}
								</optgroup>
							))}
						</select>
					</label>
					{!work || work.indexed ? (
						<>
							<label>
								{work?.kind === "film" ? "章を探す" : "場面を探す"}
								<input
									type="search"
									value={query}
									onChange={(event) => {
										setQuery(event.target.value);
										setLimit(40);
									}}
								/>
							</label>
							{work?.kind !== "film" && (
								<label>
									抽出状況
									<select
										value={state}
										onChange={(event) => {
											setState(event.target.value);
											setLimit(40);
										}}
									>
										<option value="">すべて</option>
										<option value="registered">テンプレート登録済み</option>
										<option value="hold">抽出保留</option>
										<option value="skip">登録対象外</option>
										{!work && (
											<option value="unmapped">舞台の対応待ち（映像）</option>
										)}
									</select>
								</label>
							)}
							<p role="status">
								{matches.length}
								{name}
							</p>
						</>
					) : (
						<p role="status">章の一覧を準備中です。</p>
					)}
					<ul className="episode-scene-list">
						{matches.slice(0, limit).map((scene) => (
							<li key={sourceKey(scene)}>
								<Link
									to="/scenes"
									search={{
										mode: "episodes",
										episode: work?.episode,
										source: sourceKey(scene),
									}}
									aria-current={scene === selected ? "true" : undefined}
								>
									<strong>{scene.title}</strong>
									<span>
										{!work && `${scene.work} ／ `}
										{scene.chapter ? `第${scene.chapter}章` : scene.stage}
									</span>
								</Link>
							</li>
						))}
					</ul>
					{matches.length > limit && (
						<button type="button" onClick={() => setLimit(limit + 40)}>
							さらに表示
						</button>
					)}
				</aside>
				{selected ? (
					<section className="scene-preview" aria-label={selected.title}>
						<header>
							<h2>{selected.title}</h2>
						</header>
						{!selected.chapter && (
							<div className="scene-context">
								<SourceFacts source={selected} />
								{selected.template && (
									<Link
										to="/scenes"
										search={{
											template: selected.template,
											source: sourceKey(selected),
											view:
												selected.status === "registered"
													? "template"
													: undefined,
										}}
									>
										再利用テンプレートを開く
									</Link>
								)}
							</div>
						)}
						{selected.chapter && (
							<p className="scene-context">
								映像からのテンプレート抽出は、章と舞台の対応を確認してから行います。
							</p>
						)}
						{selectedWork?.prepared ? (
							<iframe
								key={sourceKey(selected)}
								src={sourceURL(selected)}
								title={selected.chapter ? "出典映像の試写" : "出典場面の3D試写"}
							/>
						) : (
							<p className="scene-empty">この映像の試写データを準備中です。</p>
						)}
					</section>
				) : (
					<p className="scene-empty">
						作品を選び、一覧から試写する場面を開いてください。
					</p>
				)}
			</div>
		</>
	);
}

export function ScenesView() {
	const { mode } = scenesRoute.useSearch();
	return (
		<main className="studio-menu scene-catalog">
			<StudioHeader title="シーン図鑑">
				<Link to="/parts">部品図鑑</Link>
			</StudioHeader>
			<nav className="scene-catalog-tabs" aria-label="シーン図鑑の表示">
				<Link
					to="/scenes"
					search={{}}
					aria-current={!mode ? "true" : undefined}
				>
					再利用テンプレート
				</Link>
				<Link
					to="/scenes"
					search={{ mode: "episodes" }}
					aria-current={mode ? "true" : undefined}
				>
					エピソードの場面
				</Link>
			</nav>
			{mode === "episodes" ? <Episodes /> : <Templates />}
		</main>
	);
}
