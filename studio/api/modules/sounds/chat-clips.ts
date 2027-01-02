import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { HttpError } from "../../app/http-error";

type Produce = (
	directory: string,
	signal: AbortSignal,
) => Promise<Uint8Array<ArrayBuffer>>;

/** A per-work cache. Only completed files are visible, including to another tab. */
export function chatClips(
	folder: string,
	concurrency: number,
	available: (file: Bun.BunFile) => Promise<boolean> = (file) => file.exists(),
) {
	const jobs = new Map<
		string,
		{
			id: string;
			background: boolean;
			abort: AbortController;
			done: Promise<Bun.BunFile>;
		}
	>();
	const deleting = new Set<string>();
	return {
		busy: () => jobs.size > 0,
		async make(
			id: string,
			filename: string,
			current: () => void,
			produce: Produce,
			failed: string,
			/** A background render can start only in an idle queue and must yield its slot. */
			whenIdle?: () => boolean,
		) {
			const directory = join(folder, id);
			const file = Bun.file(join(directory, filename));
			const name = file.name!;
			const found = await available(file);
			current();
			if (deleting.has(id)) throw new HttpError(404, "この作品はありません。");
			if (found) return file;
			const own = jobs.get(name);
			if (own) return own.done;
			const busy = new HttpError(503, "音声の生成が混み合っています。");
			if (whenIdle && (jobs.size || !whenIdle())) throw busy;
			const yielding =
				jobs.size >= concurrency
					? [...jobs.values()].find(
							(job) => job.background && !job.abort.signal.aborted,
						)
					: undefined;
			if (jobs.size >= concurrency && !yielding) throw busy;
			yielding?.abort.abort(busy);
			const abort = new AbortController();
			const done = (async () => {
				const temporary = `${name}.part`;
				try {
					if (yielding) {
						await Promise.allSettled([yielding.done]);
						abort.signal.throwIfAborted();
					}
					await mkdir(directory, { recursive: true });
					abort.signal.throwIfAborted();
					if (await available(file)) return file;
					abort.signal.throwIfAborted();
					const audio = await produce(directory, abort.signal);
					abort.signal.throwIfAborted();
					await Bun.write(temporary, audio);
					abort.signal.throwIfAborted();
					await rename(temporary, name);
					return Bun.file(name);
				} catch (error) {
					await rm(temporary, { force: true });
					if (abort.signal.reason instanceof HttpError)
						throw abort.signal.reason;
					if (error instanceof HttpError) throw error;
					throw new HttpError(502, failed);
				} finally {
					jobs.delete(name);
				}
			})();
			jobs.set(name, { id, background: !!whenIdle, abort, done });
			return done;
		},
		async remove(id: string, removeWork: () => Promise<unknown>) {
			if (deleting.has(id)) throw new HttpError(409, "この作品は削除中です。");
			deleting.add(id);
			try {
				const pending = [...jobs.values()].filter((job) => job.id === id);
				for (const { abort } of pending) abort.abort();
				await Promise.allSettled(pending.map(({ done }) => done));
				// Leave the chat accessible for another attempt if file removal fails.
				await rm(join(folder, id), { recursive: true, force: true });
				await removeWork();
			} finally {
				deleting.delete(id);
			}
		},
	};
}
