/**
 * Opens works with their stages for the pages of a route, one at a time. A work is opened as its page is come to, and
 * closed as it is left: not by a component, which React may make twice, while a stage takes seconds.
 */
import type { Editor } from "../domains/editor/context";
import type { openHost } from "../domains/stage/drawn/host";

export function oneAtATime(
	chat?: (id: string) => Parameters<typeof openHost>[0],
) {
	/** The one whose page is there. */
	let open: Editor | undefined;
	function close() {
		open?.close();
		open = undefined;
	}
	return {
		close,
		/**
		 * `view` is loaded meanwhile: the page that is to show it. (A loader waits for nothing after this: whoever left
		 * by then would leave the stage open.)
		 */
		async open(
			id: string,
			signal: AbortSignal,
			view?: () => Promise<unknown> | undefined,
		) {
			const [openWork, { openHost }] = await Promise.all([
				import("../domains/editor/open").then(({ prepareEditor }) =>
					prepareEditor(id, signal, !!chat),
				),
				import("../domains/stage/drawn/host"),
				view?.(),
			]);
			// (Whoever has gone elsewhere meanwhile needs none.)
			signal.throwIfAborted();
			// From one work straight to another, the page is not left.
			close();
			open = openWork(openHost(chat?.(id)));
			return open;
		},
	};
}

/** Come to once more, all is opened anew: somebody else may have been at it. */
export const anew = {
	staleTime: Number.POSITIVE_INFINITY,
	gcTime: 0,
	preload: false,
};
