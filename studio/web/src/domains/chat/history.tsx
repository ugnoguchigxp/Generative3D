import { useState } from "react";
import { BookOpen, GitFork, History } from "lucide-react";
import { deeds, namesIn, told, type Work } from "@shared/play";
import { Dialog } from "../../components/ui/dialog";
import { useEditing } from "../editor/context";
import type { Revisions } from "./revisions";

const when = new Intl.DateTimeFormat("ja-JP", {
	dateStyle: "short",
	timeStyle: "short",
});

export function Script({ work }: { work: Work }) {
	const name = namesIn(work);
	return (
		<article className="chat-script">
			<h4>{work.title}</h4>
			{work.scenes.map((scene, i) => (
				<section key={scene.id}>
					<h5>
						第{i + 1}場　{scene.title}
					</h5>
					{scene.beats.map((beat) => (
						<div key={beat.id}>
							{beat.events.map((event) => (
								<p key={event.id}>
									<small>{deeds[event.do]}</small>
									<span>{told(event, name)}</span>
								</p>
							))}
						</div>
					))}
				</section>
			))}
			{!work.scenes.length && <p>まだ場面がありません。</p>}
		</article>
	);
}

function Tree({ versions: v }: { versions: Revisions }) {
	const { saved, preview } = useEditing();
	const [details, expand] = useState(false);
	const redo = v.panel === "redo";
	const rows = redo
		? v.choices.map((item) => ({ item, depth: 0, minor: false }))
		: v.rows;
	const hidden = rows.filter((row) => row.minor).length;
	if (v.error)
		return (
			<p role="alert">
				履歴を読めませんでした。{" "}
				<button type="button" className="tool" onClick={() => void v.refresh()}>
					読み直す
				</button>
			</p>
		);
	if (!v.ready) return <p role="status">履歴を読み込んでいます…</p>;
	return (
		<>
			{redo ? (
				<p>続きが複数あります。進む版を選んでください。</p>
			) : (
				<p className="hint">「見る」で試写しても、今の版は変わりません。</p>
			)}
			{hidden > 0 && (
				<label className="chat-minor">
					<input
						type="checkbox"
						checked={details}
						onChange={() => expand(!details)}
					/>
					細かい変更も表示（{hidden}件）
				</label>
			)}
			<ol className="chat-tree">
				{rows.map(({ item, depth, minor }) => {
					if (minor && !details) return null;
					const { id, parent, says, asked, madeAt, kind } = item;
					const current = id === saved.version;
					const number = v.numbers.get(id);
					const from = parent !== null ? v.numbers.get(parent) : undefined;
					const title = number
						? `第${number}版`
						: kind === "model"
							? "模型"
							: "はじまり";
					return (
						<li
							key={id}
							style={{ marginInlineStart: Math.min(depth, 4) * 14 }}
							data-branch={depth > 0}
							data-current={current}
							aria-label={title}
						>
							<div className="chat-tree-label">
								<strong>{title}</strong>
								{from && (
									<span>
										<GitFork className="icon" aria-hidden="true" />第{from}
										版から
									</span>
								)}
								{current && <b>今の版</b>}
								{preview?.version === id && <b>表示中</b>}
							</div>
							<p>
								{says ||
									asked[0]?.request ||
									(kind === "empty" ? "作成前" : "台本")}
							</p>
							{asked.length === 0 ? (
								<small className="hint">
									{when.format(new Date(madeAt))} ·{" "}
									{item.by === "ai" ? "AI" : "手編集"}
								</small>
							) : (
								<details>
									<summary>
										{when.format(new Date(madeAt))} · 依頼と返事（{asked.length}
										）
									</summary>
									{asked.map((pair, i) => (
										<div key={i}>
											<p>{pair.request}</p>
											<p>{pair.says}</p>
										</div>
									))}
								</details>
							)}
							<div className="tools">
								{!redo && number && (
									<>
										<button
											type="button"
											disabled={v.locked}
											onClick={() => void v.view(id)}
										>
											見る
										</button>
										<button
											type="button"
											disabled={v.locked}
											onClick={() => void v.view(id, true)}
										>
											ここから別案を作る
										</button>
									</>
								)}
								{!current && (
									<button
										type="button"
										disabled={v.locked}
										onClick={() => void v.choose(id)}
									>
										{redo ? "この続きへ" : "この版にする"}
									</button>
								)}
							</div>
						</li>
					);
				})}
			</ol>
		</>
	);
}

/** All scripts in creation order, including minor edits and siblings on other branches. */
function VersionSelect({ versions: v }: { versions: Revisions }) {
	const { saved } = useEditing();
	return (
		<select
			className="chat-revisions"
			aria-label="台本のリビジョン"
			title="版を選んで当時の台本を読み込む"
			value={v.shown}
			disabled={v.locked || !v.ready}
			onChange={(event) => {
				const id = Number(event.currentTarget.value);
				if (id === saved.version) v.cancel();
				else void v.view(id);
			}}
		>
			{!v.numbers.has(saved.version) && (
				<option value={saved.version}>
					今の版（{saved.model ? "模型" : "作成前"}）
				</option>
			)}
			{v.scripts.map(({ id, parent, says, asked }) => {
				const from = parent === null ? undefined : v.numbers.get(parent);
				const number = `第${v.numbers.get(id)}版`;
				const current = id === saved.version;
				const label =
					id === v.shown
						? number + (current ? "（今の版）" : "（試写中）")
						: [
								number + (current ? "（今の版）" : ""),
								from && `第${from}版から`,
								(says || asked[0]?.request || "")
									.replace(/\s+/g, " ")
									.trim()
									.slice(0, 36),
							]
								.filter(Boolean)
								.join("　");
				return (
					<option key={id} value={id}>
						{label}
					</option>
				);
			})}
		</select>
	);
}

function Steps({ versions: v }: { versions: Revisions }) {
	const { saved } = useEditing();
	return (
		<div className="tools chat-steps">
			<button
				type="button"
				disabled={v.locked || !saved.before}
				onClick={() => void v.choose("before")}
			>
				取り消す
			</button>
			<button
				type="button"
				disabled={v.locked || !saved.after}
				onClick={v.redo}
			>
				やり直す
			</button>
		</div>
	);
}

export function HistoryActions({ versions: v }: { versions: Revisions }) {
	const { saved, preview, doing } = useEditing();
	const number = v.numbers.get(v.shown);
	const title =
		v.panel === "script"
			? number
				? `第${number}版の台本`
				: "台本"
			: v.panel === "redo"
				? "やり直す版を選ぶ"
				: "版の履歴";
	const back = () => {
		if (v.loading) v.stopLoading();
		v.setPanel(undefined);
	};
	return (
		<>
			{v.scripts.length ? (
				<VersionSelect versions={v} />
			) : (
				!preview && <Steps versions={v} />
			)}
			<button
				type="button"
				className="chat-version-link"
				disabled={doing !== "nothing"}
				onClick={v.history}
			>
				<History className="icon" aria-hidden="true" />
				版の履歴
			</button>
			{number && (
				<button
					type="button"
					className="chat-version-link"
					aria-label="台本を読む"
					title="台本を読む"
					onClick={() => v.setPanel("script")}
				>
					<BookOpen className="icon" aria-hidden="true" />
					台本
				</button>
			)}
			{v.panel && (
				<Dialog open title={title} presentation="drawer" onClose={back}>
					{v.panel === "history" && !preview && v.scripts.length > 0 && (
						<Steps versions={v} />
					)}
					{v.issue && (
						<p role="alert" className="chat-state">
							{v.issue}
						</p>
					)}
					{v.panel === "script" ? (
						<Script work={preview?.judged.work ?? saved.work} />
					) : (
						<Tree versions={v} />
					)}
				</Dialog>
			)}
		</>
	);
}
