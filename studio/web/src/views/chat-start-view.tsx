import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { messageOf } from "../api";
import { Failure } from "../components/failure";
import { Composer } from "../domains/chat/composer";
import { discardChatAudio, prepareChatAudio } from "../domains/chat/audio";
import { autoplays } from "../domains/chat/autoplay";
import { handOver } from "../domains/chat/first";
import { ChatExample } from "../domains/chat/example";
import { ChatLayout } from "../domains/chat/layout";
import { useLesson } from "../domains/chat/lessons";
import { reportOf } from "../report";

const examples = [
	"自転車のギアを変えると、なぜ坂が楽になるの？",
	"海辺の天文台を見せて。",
	"馬が朝の草原を駆けるところを見せて。",
	"工房で歯車が回るところを見せて。",
	"てこの原理を見せて。",
];
const DRAFT = "chat-start-draft-after-reload";

export function ChatStartView() {
	const navigate = useNavigate();
	const lesson = useLesson();
	const [words, setWords] = useState(() => sessionStorage.getItem(DRAFT) ?? "");
	const [busy, setBusy] = useState(false);
	const input = useRef<HTMLTextAreaElement>(null);
	const [failed, fail] = useState<{
		text: string;
		report?: string | undefined;
		reload: boolean;
	}>();
	/** Whoever has gone elsewhere meanwhile is not fetched back. */
	const here = useRef(false);
	useEffect(() => {
		sessionStorage.removeItem(DRAFT);
		here.current = true;
		return () => void (here.current = false);
	}, []);
	const begin = async (request: string) => {
		if (lesson(request)) return;
		if (autoplays()) prepareChatAudio();
		setBusy(true);
		fail(undefined);
		const from = new Date();
		let asked: string | undefined;
		try {
			const { createWork } = await import("../domains/works/server");
			asked = "POST /api/works";
			const { id } = await createWork();
			if (!here.current) {
				discardChatAudio();
				return;
			}
			handOver(id, request);
			await navigate({ to: "/generative3d/$id", params: { id } });
		} catch (error) {
			discardChatAudio();
			const reload = asked === undefined;
			const text = reload
				? "画面の部品を読み込めませんでした。画面を更新して、もう一度送信してください。"
				: messageOf(error);
			fail({
				text,
				reload,
				report: reportOf({ error, text, asked, request, from }),
			});
		}
		setBusy(false);
	};
	return (
		<ChatLayout
			conversation={
				<section className="chat-start" aria-labelledby="chat-start">
					<div>
						<h2 id="chat-start">何を知りたいですか、何を見たいですか？</h2>
						<Composer
							label="見たい場面"
							placeholder="知りたい事か、見たい場面を言葉で"
							words={words}
							onWords={setWords}
							busy={busy}
							inputRef={input}
							onSend={(request) => void begin(request)}
						/>
						{failed && <p role="alert">{failed.text}</p>}
						{failed && (failed.reload || failed.report) && (
							<div className="tools">
								{failed.reload && (
									<button
										type="button"
										onClick={() => {
											sessionStorage.setItem(DRAFT, words);
											location.reload();
										}}
									>
										入力を残して更新
									</button>
								)}
								{failed.report && (
									<Failure text={failed.text} report={failed.report} />
								)}
							</div>
						)}
						<ul className="examples" aria-label="シナリオ例">
							{examples.map((text) => (
								<li key={text}>
									<button
										type="button"
										onClick={() => {
											setWords(text);
											input.current?.focus();
										}}
									>
										{text}
									</button>
								</li>
							))}
						</ul>
						<Link className="chat-lessons" to="/generative3d/lessons">
							仕組みの実験
						</Link>
					</div>
				</section>
			}
			artifact={<ChatExample />}
		/>
	);
}
