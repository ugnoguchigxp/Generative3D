/** The chats there have been, to go on with or to be rid of. */
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { chatList, type Chat } from "@shared/schemas/chats";
import { checkStatus, client, messageOf, read } from "../../api";
import { Dialog } from "../../components/ui/dialog";

/** So many are shown at first. */
const FIRST = 10;
const when = new Intl.DateTimeFormat("ja-JP", {
	dateStyle: "short",
	timeStyle: "short",
});
const nameOf = ({ title, request }: Chat) => title || request || "（題なし）";

export function Sessions({
	current,
	revision,
	onPick,
}: {
	current: string | undefined;
	revision: number | undefined;
	onPick: () => void;
}) {
	const navigate = useNavigate();
	const { data, error, refetch } = useQuery({
		queryKey: ["chats"],
		queryFn: async () => read(await client.works.$get(), chatList),
	});
	const [all, showAll] = useState(false);
	/** The one that is to go, if whoever pressed the button means it. */
	const [going, setGoing] = useState<Chat>();
	const [busy, setBusy] = useState(false);
	const [failed, fail] = useState<string>();
	const previous = useRef(revision);
	useEffect(() => {
		if (previous.current !== revision) {
			previous.current = revision;
			void refetch();
		}
	}, [revision, refetch]);
	const remove = async ({ id }: Chat) => {
		setBusy(true);
		fail(undefined);
		try {
			await checkStatus(await client.works[":id"].$delete({ param: { id } }));
			if (id === current) await navigate({ to: "/generative3d" });
		} catch (error) {
			fail(messageOf(error));
		}
		await refetch();
		setBusy(false);
		setGoing(undefined);
	};
	const shown = all
		? data
		: data?.filter((chat, i) => i < FIRST || chat.id === current);
	return (
		<section aria-labelledby="chat-sessions-title">
			<header>
				<h2 id="chat-sessions-title">セッション一覧</h2>
				<Link
					to="/generative3d"
					activeOptions={{ exact: true }}
					onClick={onPick}
				>
					<Plus className="icon" aria-hidden="true" />
					新しいチャット
				</Link>
			</header>
			<div className="chat-session-list">
				{failed && <p role="alert">{failed}</p>}
				{error ? (
					<p className="hint">セッション一覧を読み込めませんでした。</p>
				) : shown?.length ? (
					<ul>
						{shown.map((chat) => (
							<li key={chat.id} data-current={chat.id === current}>
								<Link
									to="/generative3d/$id"
									params={{ id: chat.id }}
									aria-current={chat.id === current ? "page" : undefined}
									title={`${nameOf(chat)} · ${when.format(new Date(chat.updatedAt))}`}
									onClick={onPick}
								>
									<span>{nameOf(chat)}</span>
								</Link>
								<button
									type="button"
									className="icon-button"
									aria-label={`「${nameOf(chat)}」を削除`}
									title="削除"
									onClick={() => setGoing(chat)}
								>
									<Trash2 className="icon" aria-hidden="true" />
								</button>
							</li>
						))}
					</ul>
				) : (
					<p className="hint">
						{data ? "保存済みの会話はありません。" : "読み込み中…"}
					</p>
				)}
				{data && shown && shown.length < data.length && (
					<button
						type="button"
						className="chat-sessions-more"
						onClick={() => showAll(true)}
					>
						ほかの{data.length - shown.length}件も出す
					</button>
				)}
			</div>
			<Dialog
				open={going !== undefined}
				onClose={() => setGoing(undefined)}
				title="chat を削除"
				actions={
					<>
						<button type="button" onClick={() => setGoing(undefined)}>
							やめる
						</button>
						<button
							type="button"
							className="danger"
							disabled={busy}
							onClick={() => going && void remove(going)}
						>
							削除する
						</button>
					</>
				}
			>
				{going && (
					<>
						<p>
							「{nameOf(going)}
							」の会話、音声、効果音、BGM、解説用の模型を削除します。
						</p>
						<p>
							台本は過去の版も含めて削除済みとして保存されます。元に戻せません。
						</p>
					</>
				)}
			</Dialog>
		</section>
	);
}
