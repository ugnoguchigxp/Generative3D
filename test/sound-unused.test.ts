import { expect, test } from "bun:test";
import { mkdtempSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clean, unused } from "../scripts/sound/unused";

const root = "/repo";
const path = (name: string) => `${root}/${name}`;

test("全作品の参照と映像制作の流用を残し、未使用の録音だけを選ぶ", () => {
	const used = path("scripts/play/tales/a/voices/voice-used.mp3");
	const old = path("scripts/play/tales/a/voices/voice-old.mp3");
	const borrowed = path("scripts/play/tales/b/effect.mp3");
	const named = path("works/film/music/unique-music.mp3");
	const filmOld = path("works/film/music/old.mp3");
	expect(
		unused(
			[used, old, borrowed, named, filmOld],
			new Set([used]),
			[
				{
					path: "scripts/film/film/mix.ts",
					text: '"b/effect" "unique-music"',
				},
			],
			root,
		),
	).toEqual([old, filmOld].sort());
});

test("作品のコードが短い名前や組み立てた名前で呼ぶ録音は残し、ほかの作品の同じ言葉には惑わされない", () => {
	const film = (name: string) => path(`works/film/${name}.mp3`);
	const kept = [
		"fx/tap",
		"fx/hall-1",
		"music/music-now-1",
		"music/part-2-end",
		"music/last",
		"fx/lent",
		"fx/crank-2",
		"fx/apart",
	].map(film);
	const old = ["fx/tap-9", "music/music-gone-1", "music/hidden"].map(film);
	expect(
		unused(
			[...kept, ...old],
			new Set(),
			[
				{
					path: "scripts/film/film/mix.ts",
					text: `
						for (const name of ["now", "hall"]) {
							place("works/film/music/music-" + name + "-1");
							place(own + name + "-1");
						}
						place(\`\${own}/tap.mp3\`);
						place(\`music/part-\${i}-end\`);
						const score = { last: 12 };
						place("crank-" + (1 + (i % 2)));
						// Nothing is said of the one that is hidden.
					`,
				},
				{ path: "works/other/main.ts", text: 'at("works/film/fx/", "lent")' },
				{ path: "works/third/main.ts", text: 'join(at, "film", "apart")' },
				{ path: "works/another/main.ts", text: '["hidden", "gone"]' },
			],
			root,
		),
	).toEqual(old.toSorted());
});

test("dry-run では残し、通常実行では対象の録音を削除する", () => {
	const folder = mkdtempSync(join(tmpdir(), "unused-sound-"));
	try {
		const file = join(folder, "old.mp3");
		writeFileSync(file, "sound");
		clean([file], true);
		expect(existsSync(file)).toBe(true);
		clean([file], false);
		expect(existsSync(file)).toBe(false);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
});
