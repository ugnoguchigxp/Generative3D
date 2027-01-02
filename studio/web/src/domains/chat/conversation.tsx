/** All that was said, with the newest in sight. */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { FileText, ChevronRight } from "lucide-react";
import { Failure } from "../../components/failure";
import { Asking } from "../editor/ask";
import { useEditing } from "../editor/context";
import type { Maker, Making } from "../made/maker";
import { Script } from "./history";
import type { Line, Talk } from "./talk";

/** What is said of each step on the way to a model. */
const steps: Record<NonNullable<Making["step"]>, string> = {
	planning: "頼みを読んでいます。",
	scene: "場面を書いています。1分ほどかかることがあります。",
	writing: "3Dの模型を書いています。1〜2分ほどかかります。",
	trying: "模型を動かして、検査しています。",
	mending: "検査で見つかった所を直しています。",
};

export function Conversation({
	talk,
	maker,
	preview,
	numbers,
	onView,
	locked,
}: {
	talk: Talk;
	maker: Maker;
	preview?: readonly Line[];
	numbers: Map<number, number>;
	onView: (id: number) => void;
	locked: boolean;
}) {
	const { step, plan } = useSyncExternalStore(maker.subscribe, maker.now);
	const live = useSyncExternalStore(talk.subscribe, talk.now);
	const lines = preview ?? live;
	const { doing, saved, preview: script } = useEditing();
	/** While nothing else is seen, what is to come is told in its place (../made/model.tsx). */
	const there = !!saved.model || saved.work.scenes.length > 0;
	const place = useRef<HTMLDivElement>(null);
	const asking = doing === "asking";
	const page = useRef<HTMLDetailsElement>(null);
	useEffect(() => {
		const { current } = place;
		if (!current) return;
		// A loaded script should open at its beginning, even if the last reply is long.
		current.scrollTop = page.current
			? page.current.offsetTop - 12
			: current.scrollHeight;
	}, [lines, asking, plan, script]);
	return (
		<div className="conversation" ref={place}>
			<div role="log" aria-label="会話">
				{lines.map((line, i) => (
					<div key={i} className="line" data-by={line.by}>
						{line.text && <p>{line.text}</p>}
						{line.by === "ai" && line.without && line.without.length > 0 && (
							<p className="hint">
								用意が無くて出せなかった物：{line.without.join("、")}
							</p>
						)}
						{line.version !== undefined && (
							<button
								className="chat-load-script"
								type="button"
								disabled={locked}
								aria-current={script?.version === line.version}
								onClick={() => {
									if (script?.version === line.version && page.current)
										page.current.open = true;
									onView(line.version!);
								}}
							>
								<FileText className="icon" aria-hidden="true" />
								{numbers.has(line.version)
									? `第${numbers.get(line.version)}版の`
									: "この時の"}
								台本を読み込む
								<ChevronRight className="icon" aria-hidden="true" />
							</button>
						)}
						{line.by === "page" &&
							(line.again ?? line.report) !== undefined && (
								<div className="tools">
									{line.again !== undefined && (
										<button
											type="button"
											className="small"
											disabled={locked}
											onClick={() => void talk.send(line.again!)}
										>
											もう一度頼む
										</button>
									)}
									{line.report !== undefined && (
										<Failure text={line.text} report={line.report} />
									)}
								</div>
							)}
					</div>
				))}
			</div>
			{script && !asking && (
				<details className="chat-loaded" ref={page} key={script.version} open>
					<summary>
						{numbers.has(script.version)
							? `第${numbers.get(script.version)}版の台本`
							: "読み込んだ台本"}
					</summary>
					<Script work={script.judged.work} />
				</details>
			)}
			<p className="sr-only" role="status">
				{asking && "書いています"}
			</p>
			{asking && (
				<>
					{step && plan && (
						<div className="line" data-by="ai" role="status">
							<p>{plan.says}</p>
							{there && plan.core.length > 0 && (
								<>
									<p className="hint">模型で見えるようにする事：</p>
									<ul className="hint">
										{[...plan.core, ...plan.shows].map((it) => (
											<li key={it}>{it}</li>
										))}
									</ul>
								</>
							)}
						</div>
					)}
					<Asking />
					{step && <p className="hint">{steps[step]}</p>}
				</>
			)}
		</div>
	);
}
