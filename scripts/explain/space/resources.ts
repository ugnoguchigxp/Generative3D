/** File reads are shared across different views of the same asset. Keep only successfully decoded bytes. */
export function resources(
	read: (key: string, signal: AbortSignal) => Promise<ArrayBuffer>,
) {
	const kept = new Map<string, ArrayBuffer>();
	const loading = new Map<
		string,
		{
			controller: AbortController;
			waiters: number;
			bytes: Promise<ArrayBuffer>;
		}
	>();
	return async function use<T>(
		key: string,
		signal: AbortSignal,
		decode: (bytes: ArrayBuffer) => Promise<T>,
	) {
		signal.throwIfAborted();
		const cached = kept.get(key);
		if (cached) return decode(cached.slice(0));
		let entry = loading.get(key);
		if (!entry) {
			const controller = new AbortController();
			entry = { controller, waiters: 0, bytes: read(key, controller.signal) };
			loading.set(key, entry);
		}
		const shared = entry;
		shared.waiters++;
		let released = false;
		function release() {
			if (released) return;
			released = true;
			if (--shared.waiters === 0) {
				loading.delete(key);
				if (!kept.has(key)) shared.controller.abort();
			}
		}
		signal.addEventListener("abort", release, { once: true });
		try {
			const bytes = await shared.bytes;
			signal.throwIfAborted();
			const result = await decode(bytes.slice(0));
			if (!signal.aborted) kept.set(key, bytes);
			return result;
		} finally {
			signal.removeEventListener("abort", release);
			release();
		}
	};
}
