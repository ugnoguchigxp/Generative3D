/** Makes people off the main thread: each takes a second or two, and there are many. */
import { type Card, making } from "./make";
import type { Facts } from "./facts";

declare const self: Worker;
const make = making();
self.onmessage = async ({
	data,
}: MessageEvent<{ card: Card; facts?: Facts }>) => {
	try {
		postMessage({
			id: data.card.id,
			made: (await make)(data.card, data.facts),
		});
	} catch (error) {
		postMessage({
			id: data.card.id,
			wrong: error instanceof Error ? error.message : String(error),
		});
	}
};
