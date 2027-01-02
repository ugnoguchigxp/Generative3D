import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Search } from "lucide-react";
import { useRef, useState } from "react";
import type { Profile } from "@shared/schemas/profiles";
import { StudioHeader } from "../components/studio-header";
import { PortraitPreview } from "../domains/stage/portrait-preview";

const year = (n: number) => (n < 0 ? "紀元前" : "") + Math.abs(n) + "年";

function Biography({ person }: { person: Profile }) {
	const { names, line, profile, born, died, sources } = person;
	return (
		<article className="biography" aria-labelledby="person-name">
			<header>
				<h2 id="person-name">{names[0]}</h2>
				{(born !== undefined || died !== undefined) && (
					<p className="lifespan">
						{[
							born !== undefined && year(born) + "生",
							died !== undefined && year(died) + "没",
						]
							.filter(Boolean)
							.join("　")}
					</p>
				)}
			</header>
			<PortraitPreview person={person} />
			<div>
				<h3>{line}</h3>
				<p>{profile}</p>
				<h3>出典</h3>
				<ul>
					{sources?.map((source, i) => (
						<li key={i}>
							{/^https?:\/\/[^\s]+$/.test(source) ? (
								<a target="_blank" rel="noreferrer" href={source}>
									{source.replace(/^https?:\/\//, "")}
									<ExternalLink className="icon" />
								</a>
							) : (
								source
							)}
						</li>
					))}
				</ul>
			</div>
		</article>
	);
}

const normalize = (value: string) =>
	value
		.normalize("NFKD")
		// Allow "Cezanne" while preserving Japanese voicing marks.
		.replace(/[\u0300-\u036f]/g, "")
		.normalize("NFC")
		.toLowerCase()
		.replace(/[\s・=.-]/g, "")
		.replaceAll("ルネッサンス", "ルネサンス");
async function directory({ signal }: { signal: AbortSignal }) {
	const response = await fetch("/assets/profiles.json", { signal });
	if (!response.ok) throw Error("人物台帳を読み込めませんでした。");
	const profiles: Profile[] = await response.json();
	return profiles.map((person) => {
		const names = person.names.map(normalize);
		const keywords = (person.keywords ?? []).map(normalize);
		const text = [
			...names,
			...keywords,
			normalize(person.line),
			normalize(person.profile ?? ""),
			...(person.outfits ?? []).map((o) => normalize(o.label)),
		].join("\n");
		return { person, names, keywords, text };
	});
}

function Directory({
	entries,
}: {
	entries: Awaited<ReturnType<typeof directory>>;
}) {
	const [query, search] = useState("");
	const [selected, select] = useState<Profile>();
	const [limit, setLimit] = useState(40);
	const term = normalize(query);
	const words = query.trim().split(/\s+/).map(normalize);
	// Keep matches in biographies, but show the person bearing the name first.
	const rank = ({ names, keywords }: (typeof entries)[number]) => {
		if (names.includes(term)) return 0;
		if (names.some((name) => name.includes(term))) return 1;
		return keywords.includes(term) ? 2 : 3;
	};
	const found = term
		? entries
				.filter(({ text }) => words.every((word) => text.includes(word)))
				.sort((a, b) => rank(a) - rank(b))
		: entries;
	const person = selected ?? found[0]?.person;
	const list = useRef<HTMLDivElement>(null);
	return (
		<div className="people-browser">
			<div className="people-search">
				<label>
					<Search className="icon" aria-hidden="true" />
					<input
						type="search"
						aria-label="人物を検索"
						placeholder="名前・別名・功績・衣装で検索"
						value={query}
						onChange={(event) => {
							search(event.target.value);
							select(undefined);
							setLimit(40);
							list.current!.scrollTop = 0;
						}}
					/>
				</label>
				<p role="status">{found.length.toLocaleString("ja-JP")}人</p>
				<div className="people-list" ref={list}>
					{found.slice(0, limit).map(({ person: p }) => (
						<button
							type="button"
							key={p.id}
							aria-pressed={person === p}
							onClick={() => select(p)}
						>
							<strong>{p.names[0]}</strong>
							<span>{p.line}</span>
						</button>
					))}
					{limit < found.length && (
						<button type="button" onClick={() => setLimit(limit + 40)}>
							もっと見る
						</button>
					)}
				</div>
			</div>
			{person ? (
				<Biography person={person} />
			) : (
				<p>該当する人物がいません。別の名前やキーワードで検索してください。</p>
			)}
		</div>
	);
}

export function PeopleView() {
	const { data, error } = useQuery({
		queryKey: ["profiles"],
		queryFn: directory,
		staleTime: Infinity,
	});
	return (
		<main className="studio-menu">
			<StudioHeader title="著名人プロフィール" />
			{data ? (
				<Directory entries={data} />
			) : error ? (
				<p role="alert">人物台帳を読み込めませんでした。</p>
			) : (
				<p role="status">人物を読み込んでいます…</p>
			)}
		</main>
	);
}
