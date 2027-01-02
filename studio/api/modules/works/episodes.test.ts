import { expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withEpisodeAudio } from "../../../shared/episode-audio";
import { linesOf, sample, type Track } from "../../../shared/play";
import {
	episodeDraft,
	episodeMenu,
	listEpisodes,
	openEpisode,
	preparedAudio,
} from "./episodes";
import { excluded, revisions, viewingOrder } from "./viewing-order";

it("lists the tales where no film has been made yet", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-list-"));
	const file = join(root, "scripts/play/tales/a-tale.json");
	try {
		await Bun.write(file, JSON.stringify(sample));
		expect(await listEpisodes(root)).toEqual([
			{ id: "a-tale", title: sample.title, thumbnail: false },
		]);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

it("lists tales and films in one viewing order, with new episodes at the end", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-order-"));
	const tale = (id: string, title: string) =>
		Bun.write(
			join(root, "scripts/play/tales", `${id}.json`),
			JSON.stringify({ ...sample, title }),
		);
	await Bun.write(
		join(root, "verification-reports/theater/play.html"),
		"<!--episode-->",
	);
	const film = (id: string, title: string, audio: string) =>
		Promise.all([
			Bun.write(join(root, "works", id, "main.json"), "{}"),
			Bun.write(
				join(root, "verification-reports/theater/film", id + ".js"),
				`window.episodeInfo=${JSON.stringify({ title, sound: !!audio, assets: [] })};\nwindow.episodeData=${JSON.stringify(audio)};`,
			),
		]);
	const audio = "YQ==";
	try {
		await Promise.all([
			tale("clever-hans", "馬"),
			tale("hairy-patients", "いちばん困っている人に、聞きに行く"),
			tale("five-feeble-blasts", "一人では、間に合わない"),
			film("the-cold-stove-florist", "うまくいく方法だけでは、危ない", audio),
			tale("water-for-one", "一人分の水"),
			tale("socrates", "勇気"),
			tale("archimedes", "冠"),
			tale("which-light", "Z"),
			film("eye-lens", "Y", audio),
			film("spoonful", "薬", audio),
			film("late-moon", "光", audio),
			film("gallery", "世界の名画をめぐる旅", audio),
			film("gallery-stories", "名画の中の、もうひとつの話", audio),
			film("hayabusa", "探査機", audio),
			film("quantum-cat", "X", audio),
			film("dna", "W", ""),
			tale("seven-bridges", "橋"),
			film("carry-the-one", "計算機", audio),
			tale("pretending-to-be-human", "対話"),
			film("ai-history", "機械は考えられるか", audio),
			tale("game-boy-and-proteins", "ゲーム"),
			tale("new-z", "B"),
			tale("new-b", "A"),
			tale("new-a", "A"),
		]);
		const menu = await episodeMenu(root);
		expect(new Set(viewingOrder).size).toBe(viewingOrder.length);
		expect(menu.revisions).toEqual([]);
		expect(menu.preparing).toEqual([]);
		expect(menu.episodes.map(({ id }) => id)).toEqual([
			"clever-hans",
			"which-light",
			"water-for-one",
			"the-cold-stove-florist",
			"archimedes",
			"eye-lens",
			"seven-bridges",
			"gallery",
			"late-moon",
			"carry-the-one",
			"socrates",
			"hairy-patients",
			"pretending-to-be-human",
			"quantum-cat",
			"hayabusa",
			"spoonful",
			"ai-history",
			"five-feeble-blasts",
			"gallery-stories",
			"game-boy-and-proteins",
			"new-a",
			"new-b",
			"new-z",
		]);
		expect(menu.excluded).toEqual([
			"thor-the-bride",
			"eight-barrels",
			"the-bed-that-cannot-move",
			"name-tags",
			"shield-line",
			"second-rank",
			"western",
			"gallery",
			"gallery-stories",
		]);
		for (const id of ["gallery", "gallery-stories"]) {
			expect(menu.excluded).toContain(id);
			expect(menu.episodes.filter((episode) => episode.id === id)).toHaveLength(
				1,
			);
		}
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

// 作品が揃ったときの通常欄の順番。手元の再生ページの有無には左右されない。
const numbered: readonly string[] = viewingOrder.filter(
	(id) => !excluded.has(id) && !revisions.has(id),
);

// 右の作品で知ったことを左の作品で使う。具体的な場面は studio/README.md に記す。
const learnedFrom: Record<string, string[]> = {
	"without-going-there": ["which-light"],
	"bee-map": ["without-going-there"],
	atlantic: ["faraday"],
	"eye-lens": ["which-light"],
	"falling-together": ["show-me-it-moves"],
	"tesla-at-sunset": ["faraday"],
	"ulugh-beg": ["without-going-there", "show-me-it-moves"],
	mendeleev: ["archimedes"],
	"late-moon": ["without-going-there", "show-me-it-moves"],
	"carry-the-one": ["divide-by-zero"],
	"lost-day": ["show-me-it-moves"],
	xray: ["eye-lens", "mendeleev"],
	"not-one-step": ["bernissart"],
	"current-of-light": ["tesla-at-sunset"],
	"fourth-launch": ["pascal", "falling-together"],
	"hairy-patients": ["two-wards"],
	"pretending-to-be-human": ["carry-the-one"],
	helium: ["mendeleev"],
	"quantum-cat": ["xray"],
	dna: ["darwin", "xray"],
	hayabusa: ["falling-together", "late-moon"],
	vinland: ["two-ounces"],
	bread: ["two-ounces", "mendeleev"],
	"guest-star": ["late-moon"],
	spoonful: ["two-wards"],
	"ai-history": ["pretending-to-be-human"],
	"five-feeble-blasts": ["without-going-there", "who-remembers-the-speed"],
	"six-wheels": ["faraday", "carry-the-one"],
	"uphill-boat": ["faraday", "current-of-light"],
	"ibn-al-nafis": ["two-ounces"],
	kounotori: ["falling-together", "dna"],
	"game-boy-and-proteins": ["dna", "ai-history", "kounotori"],
	"sixteenth-image": ["eye-lens", "late-moon", "helium"],
};

it("puts episodes that explain something before the ones that use it", () => {
	for (const [id, sources] of Object.entries(learnedFrom)) {
		const position = numbered.indexOf(id);
		expect(position, id).toBeGreaterThanOrEqual(0);
		for (const from of sources) {
			expect(numbered.slice(0, position), `${from} → ${id}`).toContain(from);
		}
	}
});

// 題材や話の型が近い作品。複数の系統にまたがる作品もある。
const similar = [
	// 天文・宇宙
	[
		"without-going-there",
		"show-me-it-moves",
		"falling-together",
		"ulugh-beg",
		"late-moon",
		"lost-day",
		"fourth-launch",
		"helium",
		"hayabusa",
		"guest-star",
		"six-wheels",
		"kounotori",
		"sixteenth-image",
	],
	// 動物・植物・進化
	[
		"clever-hans",
		"bernissart",
		"bee-map",
		"two-ounces",
		"darwin",
		"dna",
		"bread",
		"horse-in-motion",
	],
	// 絵画・写真
	["perspective", "horse-in-motion"],
	// 電気・機械
	[
		"faraday",
		"hisashige",
		"atlantic",
		"tesla-at-sunset",
		"carry-the-one",
		"current-of-light",
		"the-fluff-robot",
		"six-wheels",
		"uphill-boat",
	],
	// 数学・計算機・AI
	[
		"divide-by-zero",
		"seven-bridges",
		"carry-the-one",
		"pretending-to-be-human",
		"ai-history",
		"game-boy-and-proteins",
	],
	// 光・波
	[
		"which-light",
		"paper-voice",
		"eye-lens",
		"late-moon",
		"xray",
		"helium",
		"quantum-cat",
		"sixteenth-image",
	],
	// 物質・力
	[
		"faraday",
		"archimedes",
		"falling-together",
		"pascal",
		"mendeleev",
		"helium",
		"quantum-cat",
		"bread",
	],
	// 医療・人体
	[
		"two-wards",
		"eye-lens",
		"ether",
		"xray",
		"hairy-patients",
		"dna",
		"circle-and-cross",
		"spoonful",
		"ibn-al-nafis",
		"game-boy-and-proteins",
	],
	// 文字・ことば
	["unread-letters", "helen-on-stage", "circle-and-cross"],
	// 問いと対話
	["water-for-one", "socrates", "pretending-to-be-human"],
	// 仕事の工夫
	[
		"the-cold-stove-florist",
		"who-remembers-the-speed",
		"hairy-patients",
		"the-fluff-robot",
		"five-feeble-blasts",
	],
	// 化石・遺跡
	["bernissart", "not-one-step", "vinland"],
	// 船・航海
	["atlantic", "lost-day", "vinland", "five-feeble-blasts", "uphill-boat"],
];

it("separates episodes on similar subjects in the numbered list", () => {
	expect(new Set(similar.flat())).toEqual(new Set(numbered));
	for (let i = 1; i < numbered.length; i++) {
		const previous = numbered[i - 1]!;
		const current = numbered[i]!;
		const alike = similar.some(
			(group) => group.includes(previous) && group.includes(current),
		);
		expect(alike, `${previous} → ${current}`).toBe(false);
	}
});

it("lists an unfinished revision once and links it only after audio is ready", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-revisions-"));
	const id = "unfinished-film";
	const file = join(root, "verification-reports/theater/film", id + ".js");
	revisions.set(id, "改稿中の映画");
	try {
		await Bun.write(
			join(root, "scripts/play/tales/fourth-launch.json"),
			JSON.stringify(sample),
		);
		await Bun.write(join(root, "works", id, "main.json"), "{}");
		await Bun.write(
			join(root, "verification-reports/theater/play.html"),
			"<!--episode-->",
		);
		await Bun.write(
			file,
			'window.episodeInfo={"title":"仮題","sound":false,"assets":[]};',
		);
		const menu = await episodeMenu(root);
		expect(menu.revisions).toEqual([id]);
		expect(menu.preparing).toEqual([{ id, title: "改稿中の映画" }]);
		expect(menu.episodes.map((e) => e.id)).toEqual(["fourth-launch"]);
		await Bun.write(
			file,
			'window.episodeInfo={"title":"改題","sound":true,"assets":[]};\nwindow.episodeData="YQ==";',
		);
		const ready = await episodeMenu(root);
		expect(ready.preparing).toEqual([]);
		expect(ready.episodes.filter((e) => e.id === id)).toEqual([
			{ id, title: "改題", thumbnail: false },
		]);
	} finally {
		revisions.delete(id);
		await rm(root, { recursive: true, force: true });
	}
});

it("keeps a work's dictionary editable when opening a prepared episode", async () => {
	const id = "bee-map";
	const draft = await episodeDraft(id, (await openEpisode(id))!);
	const read = () =>
		linesOf(draft).find((it) => it.text.includes("館の中にあるよ"))!.asked.read;
	expect(read()).toContain("かんの中にあるよ");
	delete draft.sound!.dictionary;
	expect(read()).toContain("やかたの中にあるよ");
});

it("reads a prepared mix and its original script together", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-mix-"));
	const id = "an-episode";
	const file = join(root, "verification-reports/theater/sound", id + ".js");
	const track = {
		clips: { hoof: { data: "hoof", seconds: 0.4 } },
		voices: [],
		scenes: {},
		deeds: [],
		steps: {},
		wet: [],
		hoofs: ["hoof"],
		prelude: 2,
	} satisfies Track;
	const saved = (mix: string) =>
		Bun.write(
			file,
			`window.episodeInfo={};\nwindow.episodeData={"work":${JSON.stringify(sample)},"track":${mix}};`,
		);
	try {
		expect(await preparedAudio(id, root)).toBeUndefined();
		await saved(JSON.stringify(track));
		const audio = await preparedAudio(id, root);
		expect(audio).toEqual({ work: sample, track });
		expect(withEpisodeAudio(sample, undefined, audio)).toMatchObject({
			hoofs: ["episode/hoof"],
			clips: { "episode/hoof": track.clips.hoof },
		});
		await saved("{");
		expect(await preparedAudio(id, root)).toBeUndefined();
		await Bun.write(file, "<!doctype html>");
		expect(await preparedAudio(id, root)).toBeUndefined();
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

it("gives a script without voices those that its score has, and leaves what it says itself", async () => {
	const id = "tesla-at-sunset";
	const { sound: _, ...work } = (await openEpisode(id))!;
	const silent = { ...work, cast: work.cast.map(({ voice: _, ...it }) => it) };
	const draft = await episodeDraft(id, silent);
	expect(draft.sound?.told).toMatchObject({ name: expect.any(String) });
	const voices = draft.cast.map(({ voice }) => voice);
	expect(voices.filter(Boolean).length).toBeGreaterThan(1);
	for (const voice of voices)
		if (voice) expect(voice).toMatchObject({ pace: expect.any(Number) });
	const own = { name: voices.find(Boolean)!.name, pace: 0.9 };
	const [first, ...others] = silent.cast;
	const { cast } = await episodeDraft(id, {
		...silent,
		cast: [{ ...first!, voice: own }, ...others],
	});
	expect(cast[0]!.voice).toEqual(own);
	expect(await episodeDraft("no-such-score", silent)).toBe(silent);
});
