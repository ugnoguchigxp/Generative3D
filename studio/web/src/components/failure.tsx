/** Opens by itself where something went wrong, with all that is known of it to be copied; and once more by its button. */
import { Copy } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "./ui/dialog";

export function Failure({ text, report }: { text: string; report: string }) {
	const [open, setOpen] = useState(true);
	const [copied, setCopied] = useState<boolean>();
	const place = useRef<HTMLTextAreaElement>(null);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(report);
			setCopied(true);
		} catch {
			// (The browser may not let it: then it is there to be taken by hand.)
			place.current?.select();
			setCopied(false);
		}
	};
	const close = () => {
		setOpen(false);
		setCopied(undefined);
	};
	return (
		<>
			<button type="button" className="small" onClick={() => setOpen(true)}>
				エラーの詳細
			</button>
			{/* (Not among the words and buttons where it is told: it looks like none of them.) */}
			{createPortal(
				<Dialog
					open={open}
					onClose={close}
					title="エラーが起きました"
					actions={
						<button
							type="button"
							className="primary"
							onClick={() => void copy()}
						>
							<Copy className="icon" aria-hidden="true" />
							コピーする
						</button>
					}
				>
					<div className="failure">
						<p>{text}</p>
						<p className="hint">
							下の文をコピーして、Claude Code
							などにそのまま貼り付けると、原因を調べてもらえます。
						</p>
						<textarea
							ref={place}
							aria-label="エラーの内容"
							readOnly
							rows={12}
							value={report}
						/>
						<p role="status">
							{copied === true && "コピーしました。"}
							{copied === false &&
								"コピーできませんでした。選んである文を、手でコピーしてください。"}
						</p>
					</div>
				</Dialog>,
				document.body,
			)}
		</>
	);
}
