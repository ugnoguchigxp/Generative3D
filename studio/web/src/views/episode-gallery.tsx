import { useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { useEffect } from "react";
import { listEpisodes } from "../domains/works/menu";

const stageImage = new URL("../../assets/episode-stage.webp", import.meta.url)
	.href;

type Menu = Awaited<ReturnType<typeof listEpisodes>>;

function EpisodeCards({
	episodes,
	numbered = false,
}: {
	episodes: Menu["main"];
	numbered?: boolean;
}) {
	const List = numbered ? "ol" : "ul";
	return (
		<List
			className="episode-cards"
			role="list"
			aria-label={numbered ? "エピソード一覧" : undefined}
			aria-describedby={numbered ? "episode-order" : undefined}
		>
			{episodes.map(({ id, title, thumbnail }, index) => (
				<li key={id}>
					<a href={`/episodes/${id}`}>
						<img
							className="catalog-cover"
							src={thumbnail ? `/api/episodes/${id}/thumbnail` : stageImage}
							alt=""
							width={640}
							height={360}
							loading="lazy"
						/>
						<span className="episode-caption">
							{numbered && (
								<span className="episode-number" aria-hidden="true">
									{index + 1}.
								</span>
							)}
							<span>{title}</span>
							<span className="episode-open" aria-hidden="true">
								<Play className="icon" />
							</span>
						</span>
					</a>
				</li>
			))}
		</List>
	);
}

function Program({ main, revisions, excluded, preparing }: Menu) {
	// When arriving by a bookmark the section did not exist at navigation time.
	useEffect(() => {
		const anchor = location.hash.slice(1);
		if (anchor) document.getElementById(anchor)?.scrollIntoView();
	}, []);
	const revisionCount = revisions.length + preparing.length;
	if (!main.length && !revisionCount && !excluded.length)
		return <p className="hint">エピソードはまだありません。</p>;
	return (
		<>
			<p className="hint">
				全{main.length + revisionCount + excluded.length}作品
			</p>
			<nav className="episode-index" aria-label="掲載区分">
				{main.length > 0 && (
					<a href="#main-list">
						エピソード一覧 <span>{main.length}</span>
					</a>
				)}
				{revisionCount > 0 && (
					<a href="#revisions">
						改稿 <span>{revisionCount}</span>
					</a>
				)}
				{excluded.length > 0 && (
					<a href="#excluded">
						選外一覧 <span>{excluded.length}</span>
					</a>
				)}
			</nav>
			{main.length > 0 && (
				<div id="main-list" className="episode-section">
					<p className="hint" id="episode-order">
						番号の順に見ると、前の話で知ったことが後の話で役に立ちます。
					</p>
					<EpisodeCards episodes={main} numbered />
				</div>
			)}
			{revisionCount > 0 && (
				<section
					id="revisions"
					className="episode-section"
					aria-labelledby="revision-title"
				>
					<h3 id="revision-title">改稿</h3>
					{revisions.length > 0 && <EpisodeCards episodes={revisions} />}
					{preparing.map(({ id, title }) => (
						<p key={id} className="episode-pending">
							{title}
							<span>再生準備中</span>
						</p>
					))}
				</section>
			)}
			{excluded.length > 0 && (
				<section
					id="excluded"
					className="episode-section"
					aria-labelledby="excluded-title"
				>
					<h3 id="excluded-title">選外一覧</h3>
					<EpisodeCards episodes={excluded} />
				</section>
			)}
		</>
	);
}

export function EpisodeGallery() {
	const { data, error, isPending } = useQuery({
		queryKey: ["episodes"],
		queryFn: listEpisodes,
	});
	return (
		<section className="episodes" aria-labelledby="episode-title">
			<header className="episode-hero">
				<img src={stageImage} alt="" fetchPriority="high" />
				<h2 id="episode-title">エピソード</h2>
			</header>
			{isPending && (
				<p className="hint" role="status">
					読んでいます…
				</p>
			)}
			{error && (
				<p className="faults" role="alert">
					エピソード一覧を読み込めませんでした。
				</p>
			)}
			{data && <Program {...data} />}
		</section>
	);
}
