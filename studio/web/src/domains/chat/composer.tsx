/** Where somebody writes what they want to see. */
import { ArrowUp } from "lucide-react";
import { useEffect, useRef, type RefObject } from "react";

export function Composer({
	label,
	placeholder,
	words,
	onWords,
	busy,
	readOnly,
	onSend,
	inputRef,
}: {
	label: string;
	placeholder: string;
	words: string;
	onWords: (words: string) => void;
	/** More can be written meanwhile, and not sent. */
	busy: boolean;
	/** A branch request stays in the field until the server confirms it. */
	readOnly?: boolean;
	onSend: (words: string) => void;
	inputRef?: RefObject<HTMLTextAreaElement | null>;
}) {
	const local = useRef<HTMLTextAreaElement>(null);
	const place = inputRef ?? local;
	useEffect(() => {
		// Whoever pressed a button that cannot be pressed any more, or has gone, goes on writing here.
		const at = document.activeElement;
		if (!at || at === document.body || at.matches(":disabled"))
			place.current?.focus();
	}, [busy, place]);
	const said = words.trim();
	const send = () => {
		if (said && !busy) onSend(said);
	};
	return (
		<div className="composer">
			<form
				onSubmit={(event) => {
					event.preventDefault();
					send();
				}}
			>
				<textarea
					aria-label={label}
					ref={place}
					rows={3}
					maxLength={1000}
					readOnly={readOnly}
					value={words}
					placeholder={placeholder}
					onChange={(event) => onWords(event.target.value)}
					onKeyDown={(event) => {
						// (The Enter that ends the choosing of characters sends nothing. Safari tells it by 229 alone.)
						const choosing =
							event.nativeEvent.isComposing ||
							event.nativeEvent.keyCode === 229;
						if (event.key !== "Enter" || event.shiftKey || choosing) return;
						event.preventDefault();
						send();
					}}
				/>
				<button
					type="submit"
					className="icon-button primary"
					aria-label="送る"
					title="送る"
					disabled={!said || busy}
				>
					<ArrowUp className="icon" aria-hidden="true" />
				</button>
			</form>
		</div>
	);
}
