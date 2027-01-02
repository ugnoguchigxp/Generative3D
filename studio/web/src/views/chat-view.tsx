import { Link } from "@tanstack/react-router";
import { useState, useSyncExternalStore, useRef } from "react";
import type { VersionList } from "@shared/schemas/works";
import { HistoryActions } from "../domains/chat/history";
import { useRevisions, type Revisions } from "../domains/chat/revisions";
import { ChatArtifact } from "../domains/chat/artifact";
import { Autoplay } from "../domains/chat/autoplay";
import { Composer } from "../domains/chat/composer";
import { Conversation } from "../domains/chat/conversation";
import { ChatLayout } from "../domains/chat/layout";
import { useLesson } from "../domains/chat/lessons";
import type { Talk } from "../domains/chat/talk";
import { VoiceCast } from "../domains/chat/voice-cast";
import {
	EditorProvider,
	useEditing,
	useEditor,
	usePlaying,
	type Editor,
} from "../domains/editor/context";
import type { Maker } from "../domains/made/maker";
import {
	ModelComing,
	ModelControls,
	ModelPicture,
} from "../domains/made/model";
import type { Room as ModelRoom } from "../domains/made/drawn/room";
import { Stage } from "../domains/stage/stage";
import { Transport } from "../domains/stage/transport";

type Made = { room: ModelRoom; maker: Maker };

/** A work, and what is said about it. */
export function ChatView({
	editor,
	talk,
	made,
	history,
}: {
	history?: VersionList;
	editor: Editor;
	talk: Talk;
	made: Made;
}) {
	return (
		<EditorProvider editor={editor}>
			<Room talk={talk} made={made} history={history} />
		</EditorProvider>
	);
}

function ChatTalk({
	talk,
	maker,
	versions: v,
}: {
	talk: Talk;
	maker: Maker;
	versions: Revisions;
}) {
	const { saved, cut, preview, doing } = useEditing();
	const { host, session } = useEditor();
	const lesson = useLesson();
	const [words, setWords] = useState("");
	const [drafts, setDrafts] = useState<Record<number, string>>({});
	const draft = preview ? (drafts[preview.version] ?? "") : "";
	const setDraft = (text: string) => {
		if (preview) setDrafts((old) => ({ ...old, [preview.version]: text }));
	};
	// A lost reply might already have been committed. Keep its key with this parent's draft.
	const retries = useRef(new Map<number, { request: string; key: string }>());
	const number = v.numbers.get(v.shown);
	const send = async (said: string) => {
		if (preview) {
			if (!v.writing) return;
			v.fail(undefined);
			const base = preview.version;
			const retry = retries.current.get(base);
			const key = retry?.request === said ? retry.key : crypto.randomUUID();
			retries.current.set(base, { request: said, key });
			host.wakeAudio?.();
			const child = await talk.branch(said, base, key, v.lines ?? []);
			if (!child) {
				const { told } = session.now();
				v.fail(
					told?.wrong
						? told.text
						: [told?.text, "別案は保存されていません。"]
								.filter(Boolean)
								.join(" "),
				);
				return;
			}
			if (child !== session.now().saved.version)
				v.fail("保存済みの別案は版の履歴から開けます。");
			retries.current.delete(base);
			setDraft("");
			v.write(false);
			return;
		}
		setWords("");
		if (!lesson(said, saved.id)) {
			host.wakeAudio?.();
			if ((await talk.send(said)) === "answered") void v.refresh();
		}
	};
	return (
		<section className="chat-talk" aria-label="chat">
			<div>
				{cut && (
					<p className="chat-state" role="status">
						サーバーにつながりません
					</p>
				)}
				{v.issue && !v.panel && (
					<p role="alert" className="chat-state">
						{v.issue}
					</p>
				)}
				{v.loading && (
					<p role="status" className="hint">
						台本を読み込んでいます…
					</p>
				)}
				{preview && (
					<div className="chat-preview">
						<strong>
							{number ? `第${number}版` : "選んだ版"}
							{v.writing ? "から台本を直す" : "を表示中"}
						</strong>
						<button
							className="chat-version-link"
							type="button"
							disabled={doing !== "nothing"}
							onClick={v.cancel}
						>
							今の版に戻る
						</button>
					</div>
				)}
			</div>
			<Conversation
				talk={talk}
				maker={maker}
				preview={v.lines}
				numbers={v.numbers}
				onView={(id) => void v.view(id)}
				locked={v.locked}
			/>
			<div className="chat-input">
				{preview && !v.writing ? (
					<div className="tools">
						<button
							type="button"
							className="primary"
							disabled={v.locked}
							onClick={() => v.write(true)}
						>
							ここから別案を作る
						</button>
						{preview.version !== saved.version && (
							<button
								type="button"
								disabled={v.locked}
								onClick={() => void v.choose(preview.version)}
							>
								この版にする
							</button>
						)}
					</div>
				) : (
					<>
						{!preview && saved.after && (
							<p className="hint">ここから変更すると、別の続きができます。</p>
						)}
						<Composer
							label={preview ? "別案の依頼" : "続けて頼む"}
							placeholder={
								preview ? "この版をどう変えますか" : "続けて聞く、変えてみる"
							}
							words={preview ? draft : words}
							onWords={preview ? setDraft : setWords}
							busy={v.locked}
							readOnly={!!preview && doing === "asking"}
							onSend={(said) => void send(said)}
						/>
					</>
				)}
			</div>
		</section>
	);
}

function Room({
	talk,
	made,
	history,
}: {
	talk: Talk;
	made: Made;
	history?: VersionList;
}) {
	const versions = useRevisions(talk, history);
	const { saved, doing, preview } = useEditing();
	const { session } = useEditor();
	const model = preview ? undefined : saved.model;
	const title =
		preview?.judged.work.title ?? model?.plan.title ?? saved.work.title;
	const speech = usePlaying((now) => now.speech);
	const effect = usePlaying((now) => now.effect);
	const busy = versions.locked || !!preview;
	const { step, plan } = useSyncExternalStore(
		made.maker.subscribe,
		made.maker.now,
	);
	const coming = !!step && !!plan?.core.length && !saved.work.scenes.length;
	return (
		<ChatLayout
			current={saved.id}
			revision={saved.revision}
			conversation={
				<ChatTalk
					key={saved.id}
					talk={talk}
					maker={made.maker}
					versions={versions}
				/>
			}
			artifact={
				<ChatArtifact
					title={title}
					actions={
						<>
							<HistoryActions versions={versions} />
							{!model && !preview && (
								<Link to="/works/$id" params={{ id: saved.id }}>
									細かく直す
								</Link>
							)}
						</>
					}
				>
					{model ? (
						<>
							<ModelPicture room={made.room} />
							<ModelControls
								room={made.room}
								maker={made.maker}
								busy={busy}
								take={() =>
									void made.maker
										.take(session)
										.then((says) => says && talk.tell(says))
								}
							/>
						</>
					) : coming ? (
						<ModelComing maker={made.maker} />
					) : (
						<>
							<Stage
								empty={
									doing === "asking"
										? "作っています…"
										: "まだ何もありません。知りたい事か、見たい場面を書いてください。"
								}
							/>
							<div className="chat-playback">
								<Transport play="再生する" named />
								<div className="chat-playback-settings">
									<Autoplay />
									{!preview &&
										(saved.work.scenes.length > 0 ||
											saved.work.cast.length > 0) && (
											<VoiceCast key={saved.id} />
										)}
								</div>
								{speech && (
									<p className="chat-state" role="status">
										{speech === "waiting"
											? effect === "waiting"
												? "次の効果音を待っています…"
												: "次のせりふの音声を待っています…"
											: speech === "blocked"
												? "音声を有効にするには「再生する」を押してください。"
												: "音声を作れなかったせりふは字幕で表示します。"}
									</p>
								)}
								{effect === "failed" && speech !== "waiting" && (
									<p className="chat-state" role="status">
										作れなかった効果音を省いて再生します。
									</p>
								)}
							</div>
						</>
					)}
				</ChatArtifact>
			}
		/>
	);
}
