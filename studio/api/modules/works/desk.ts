/** Where an AI is asked, one request at a time, whichever work it is for. */
import { HttpError } from "../../app/http-error";
import {
	createStructuredLogRecord,
	errorLogFields,
	writeStructuredLog,
} from "../../app/structured-log";

/** Letters of what went wrong that the page is told. */
const DETAIL = 2000;

export function createDesk(stopping: AbortSignal) {
	let busy = false;
	const ended = () =>
		stopping.aborted
			? new HttpError(
					503,
					"サーバーが入れ替わったため、書くのが途中で止まりました。もう一度頼んでください。",
				)
			: // (Nobody reads this: whoever asked has gone.)
				new HttpError(499, "やめました。");
	/** What the AI gives, or, in words for people, why there is nothing. */
	async function answered<T>(signal: AbortSignal, ask: () => Promise<T>) {
		try {
			const answer = await ask();
			if (signal.aborted) throw ended();
			return answer;
		} catch (error) {
			if (signal.aborted) throw ended();
			writeStructuredLog(
				createStructuredLogRecord(
					"error",
					"writer_error",
					errorLogFields(error),
				),
			);
			throw new HttpError(
				502,
				"AI から答えをもらえませんでした。claude の命令が使えるかを確かめてください。",
				{
					detail: (error instanceof Error
						? `${error.name}: ${error.message}`
						: String(error)
					).slice(0, DETAIL),
				},
			);
		}
	}
	return {
		/** Does something while nobody else does. `cut` says that whoever asked has gone. */
		async alone<T>(
			cut: AbortSignal,
			act: (
				signal: AbortSignal,
				answered: <A>(ask: () => Promise<A>) => Promise<A>,
			) => Promise<T>,
		) {
			if (busy)
				throw new HttpError(
					429,
					"AI は、ほかの頼みを書いています。終わってから頼んでください。",
				);
			busy = true;
			const signal = AbortSignal.any([cut, stopping]);
			try {
				return await act(signal, (ask) => answered(signal, ask));
			} finally {
				busy = false;
			}
		},
	};
}
export type Desk = ReturnType<typeof createDesk>;
