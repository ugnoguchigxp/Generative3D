import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { ChatEffect } from "../../../shared/chat-effects";
import { isMp3 } from "../../../shared/making";
import { HttpError } from "../../app/http-error";
import { chatClips } from "./chat-clips";

type Render = (
	cue: ChatEffect,
	folder: string,
	signal: AbortSignal,
) => Promise<Uint8Array<ArrayBuffer>>;
type Renderer = {
	version: (kind?: ChatEffect["kind"]) => Promise<string>;
	render: Render;
};

export const effectFormat = (cue: ChatEffect) =>
	cue.kind === "ambient" ? "wav" : "mp3";

/** The middle leads into the overlapped tail and head, then back into the middle. */
const loop =
	"[0:a]asplit=3[a][b][c];[a]atrim=start=0.10:end=0.25,asetpts=PTS-STARTPTS[head];[b]atrim=start=7.75:end=7.90,asetpts=PTS-STARTPTS[tail];[c]atrim=start=0.25:end=7.75,asetpts=PTS-STARTPTS[body];[tail][head]acrossfade=d=0.15[seam];[body][seam]concat=n=2:v=0:a=1[out]";

export function csoundEffects(root: string): Renderer | undefined {
	const ffmpeg = Bun.which("ffmpeg");
	const binary = "tools/csound/csound";
	if (
		!ffmpeg ||
		!Bun.which("ffprobe") ||
		!["cli.ts", binary, "tools/soundfont/GeneralUser-GS.sf2"].every((file) =>
			existsSync(join(root, file)),
		)
	)
		return undefined;
	let version: Promise<string> | undefined;
	let musicVersion: Promise<string> | undefined;
	const musicFingerprint = async (base: Promise<string>) => {
		const hash = new Bun.CryptoHasher("sha256").update(await base);
		for (const file of ["music/office.ts", "src/notes.ts", "src/font.ts"])
			hash.update(await Bun.file(join(root, file)).bytes());
		return hash.digest("hex");
	};
	const fingerprint = async () => {
		const score = (await readdir(join(root, "orc")))
			.filter((file) => file.endsWith(".orc"))
			.sort();
		const files = [
			binary,
			"cli.ts",
			"src/book.ts",
			"src/run.ts",
			"src/finish.ts",
			...score.map((file) => `orc/${file}`),
		];
		const hash = new Bun.CryptoHasher("sha256").update(loop);
		for (const file of files)
			hash.update(await Bun.file(join(root, file)).bytes());
		return hash.digest("hex");
	};
	return {
		version(kind) {
			version ??= fingerprint();
			return kind === "music"
				? (musicVersion ??= musicFingerprint(version))
				: version;
		},
		async render(cue, directory, cancel) {
			const scratch = await mkdtemp(join(directory, ".render-"));
			const signal = AbortSignal.any([
				cancel,
				AbortSignal.timeout(cue.kind === "music" ? 12_000 : 5000),
			]);
			async function run(command: string[]) {
				signal.throwIfAborted();
				const process = Bun.spawn(command, {
					cwd: root,
					signal,
					stdin: "ignore",
					stdout: "ignore",
					stderr: "ignore",
				});
				if ((await process.exited) !== 0)
					throw new Error("Effect rendering failed");
				signal.throwIfAborted();
			}
			try {
				const file = join(scratch, `effect.${effectFormat(cue)}`);
				const ambient = cue.kind === "ambient";
				const raw = ambient ? join(scratch, "raw.wav") : file;
				await run([
					process.execPath,
					"--no-orphans",
					join(root, "cli.ts"),
					"make",
					cue.preset,
					"--to",
					raw,
					...(ambient ? ["--seconds", "8"] : []),
				]);
				if (ambient)
					await run([
						ffmpeg,
						"-v",
						"error",
						"-nostdin",
						"-i",
						raw,
						"-filter_complex",
						loop,
						"-map",
						"[out]",
						"-c:a",
						"pcm_s16le",
						file,
					]);
				return await Bun.file(file).bytes();
			} finally {
				await rm(scratch, { recursive: true, force: true });
			}
		},
	};
}

export type ChatEffects = ReturnType<typeof createChatEffects>;

export function createChatEffects(folder: string, renderer?: Renderer) {
	const cache = chatClips(folder, 2);
	return {
		async make(
			id: string,
			cue: ChatEffect,
			current: () => void,
			speechBusy = () => false,
		) {
			if (!renderer)
				throw new HttpError(424, "Csound の効果音が設定されていません。");
			const format = effectFormat(cue);
			const version = await renderer.version(cue.kind);
			const key = Bun.CryptoHasher.hash(
				"sha256",
				`${version}\n${format}\n${cue.preset}`,
				"hex",
			);
			return cache.make(
				id,
				`${key}.${format}`,
				current,
				async (directory, signal) => {
					const bytes = await renderer.render(cue, directory, signal);
					const header = Buffer.from(bytes.subarray(0, 12));
					const wav =
						bytes.length > 44 &&
						header.toString("ascii", 0, 4) === "RIFF" &&
						header.toString("ascii", 8, 12) === "WAVE";
					if (format === "wav" ? !wav : !isMp3(bytes))
						throw new Error("Invalid effect audio");
					return bytes;
				},
				"Csound の効果音を作れませんでした。",
				cue.kind === "music" ? () => !speechBusy() : undefined,
			);
		},
		remove: cache.remove,
	};
}
