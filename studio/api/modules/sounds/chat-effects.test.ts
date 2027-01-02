import { expect, it } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repositoryRoot } from "../../../shared/root";
import { createChatEffects, csoundEffects } from "./chat-effects";

const valve = { kind: "action", target: "tap", preset: "steam-valve" } as const;
const rain = { kind: "ambient", target: "room", preset: "rain" } as const;
const music = { kind: "music", target: "@music", preset: "question" } as const;

it("admits music only while idle and hands both slots back to foreground sounds", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-score-"));
	const finish = Promise.withResolvers<void>();
	try {
		const bytes = await Bun.file(
			join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
		).bytes();
		const first = Promise.withResolvers<void>();
		const both = Promise.withResolvers<void>();
		const score = Promise.withResolvers<AbortSignal>();
		let running = 0;
		let peak = 0;
		let attempts = 0;
		const effects = createChatEffects(root, {
			version: async () => "test",
			async render(cue, _, signal) {
				peak = Math.max(peak, ++running);
				try {
					if (cue.kind === "music") {
						if (++attempts === 1) {
							score.resolve(signal);
							await new Promise<void>((resolve) =>
								signal.addEventListener("abort", () => resolve(), {
									once: true,
								}),
							);
							signal.throwIfAborted();
						}
					} else {
						if (cue.preset === "steam-valve") first.resolve();
						else both.resolve();
						await finish.promise;
					}
					return bytes;
				} finally {
					running--;
				}
			},
		});
		const current = () => {};
		await expect(
			effects.make("work", music, current, () => true),
		).rejects.toMatchObject({ status: 503 });
		const interrupted = expect(
			effects.make("work", music, current),
		).rejects.toMatchObject({ status: 503 });
		const signal = await score.promise;
		const action = effects.make("another", valve, current);
		await first.promise;
		expect(signal.aborted).toBe(false);
		const bell = effects.make(
			"work",
			{ ...valve, preset: "desk-bell" },
			current,
		);
		await both.promise;
		expect(signal.aborted).toBe(true);
		await interrupted;
		expect(peak).toBe(2);
		await expect(effects.make("work", music, current)).rejects.toMatchObject({
			status: 503,
		});
		finish.resolve();
		await Promise.all([action, bell]);
		const saved = await effects.make("work", music, current);
		expect((await effects.make("work", music, current, () => true)).name).toBe(
			saved.name,
		);
		expect(attempts).toBe(2);
	} finally {
		finish.resolve();
		await rm(root, { recursive: true, force: true });
	}
});

it("cancels unfinished effects and removes only the deleted session's files", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-effects-"));
	try {
		const started = Promise.withResolvers<void>();
		const effects = createChatEffects(root, {
			version: async () => "test",
			async render(_, directory, signal) {
				await Bun.write(join(directory, "scratch"), "unfinished");
				started.resolve();
				await new Promise<void>((resolve) =>
					signal.addEventListener("abort", () => resolve(), { once: true }),
				);
				signal.throwIfAborted();
				return new Uint8Array();
			},
		});
		await Bun.write(join(root, "other", "keep"), "other");
		const pending = expect(
			effects.make("work", valve, () => {}),
		).rejects.toMatchObject({ status: 502 });
		await started.promise;
		await effects.remove("work", async () => {});
		await pending;
		expect(await readdir(root)).toEqual(["other"]);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

it("renders an ambient loop and removes scratch files even if the renderer fails", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-csound-"));
	try {
		expect(csoundEffects(root)).toBeUndefined();
		for (const path of [
			"tools/csound/csound",
			"tools/soundfont/GeneralUser-GS.sf2",
			"src/book.ts",
			"src/run.ts",
			"src/finish.ts",
			"src/notes.ts",
			"src/font.ts",
			"music/office.ts",
			"orc/rain.orc",
		])
			await Bun.write(join(root, path), path);
		await Bun.write(
			join(root, "cli.ts"),
			`
			if (Bun.argv[3] !== "rain") process.exit(1);
			const output = Bun.argv[Bun.argv.indexOf("--to") + 1];
			const samples = 8 * 8000;
			const wav = Buffer.alloc(44 + 2 * samples);
			wav.write("RIFF", 0);
			wav.writeUInt32LE(wav.length - 8, 4);
			wav.write("WAVEfmt ", 8);
			wav.writeUInt32LE(16, 16);
			wav.writeUInt16LE(1, 20);
			wav.writeUInt16LE(1, 22);
			wav.writeUInt32LE(8000, 24);
			wav.writeUInt32LE(16000, 28);
			wav.writeUInt16LE(2, 32);
			wav.writeUInt16LE(16, 34);
			wav.write("data", 36);
			wav.writeUInt32LE(2 * samples, 40);
			await Bun.write(output, wav);
		`,
		);
		const renderer = csoundEffects(root)!;
		expect(renderer.version()).toBe(renderer.version());
		expect(await renderer.version("music")).not.toBe(await renderer.version());
		const signal = new AbortController().signal;
		const loop = await renderer.render(rain, root, signal);
		expect(Buffer.from(loop).toString("ascii", 8, 12)).toBe("WAVE");
		await expect(renderer.render(valve, root, signal)).rejects.toThrow(
			"Effect rendering failed",
		);
		expect(
			(await readdir(root)).filter((name) => name.startsWith(".render-")),
		).toEqual([]);

		const latest = () => {};
		const effects = createChatEffects(root, renderer);
		expect(await (await effects.make("work", rain, latest)).exists()).toBe(
			true,
		);
		await expect(
			createChatEffects(root).make("work", rain, latest),
		).rejects.toThrow("Csound の効果音が設定されていません");
		const invalid = createChatEffects(root, {
			version: async () => "invalid-audio",
			render: async () => new Uint8Array(1),
		});
		await expect(invalid.make("work", rain, latest)).rejects.toThrow(
			"Csound の効果音を作れませんでした",
		);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
