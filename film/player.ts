/**
 * Plays a film in the one player of all episodes (../scripts/play/controls.ts and page.html). A film has no player and
 * no page of its own: scripts/film/episode-page.ts puts it in here.
 */
import { WebGLRenderer } from "three";
import { createClock } from "../src/player/clock";
import {
	controls,
	element,
	fitted,
	heardWith,
	type Listed,
	now,
	paint,
	type Playhead,
	toggle,
	waiting,
} from "../scripts/play/controls";
import type { Episode } from "./episode";
import type { Film } from "./types";

/** The finished sound is the clock: the picture is drawn for the second that is heard. */
function clockOf(
	sound: HTMLAudioElement,
	seconds: number,
	lines: readonly { from: number; to: number }[],
): Playhead {
	// (The recording may be some milliseconds longer or shorter than the film.)
	const at = () =>
		sound.ended ? seconds : Math.min(seconds, sound.currentTime);
	return {
		seconds: () => seconds,
		at,
		playing: () => !sound.paused && !sound.ended,
		play() {
			if (!sound.paused) return;
			// (Half a sentence says nothing: as in every other episode, from where it begins.)
			const t = at();
			const cut = lines.find(({ from, to }) => from < t && t < to);
			if (cut) sound.currentTime = cut.from;
			sound.play().catch((error: Error) => {
				if (error.name !== "AbortError")
					window.playbackFailed(`音を鳴らせませんでした：${String(error)}`);
			});
		},
		stop: () => sound.pause(),
		to(second) {
			sound.currentTime = second;
		},
		speed: () => sound.playbackRate,
		hasten(speed) {
			sound.playbackRate = speed;
		},
	};
}
const loaded = (sound: HTMLAudioElement) =>
	new Promise<void>((resolve, reject) => {
		const failed = () => reject(new Error("音声を読み込めません。"));
		if (sound.error) failed();
		else if (sound.readyState >= sound.HAVE_METADATA) resolve();
		sound.addEventListener("loadedmetadata", () => resolve());
		sound.addEventListener("error", failed);
	});
/** All samples of the sound that the page has with it, for a video. */
async function samplesOf({ src }: HTMLAudioElement) {
	const bytes = Uint8Array.fromBase64(src.slice(src.indexOf(",") + 1));
	return new OfflineAudioContext(2, 1, 48000).decodeAudioData(bytes.buffer);
}

async function open(film: Film, { scenes, revealOnCue }: Episode) {
	if (film.subtitle)
		throw new Error("字幕は、作品の canvas に描いてください。");
	const { duration, fps, seed } = film;
	const [width, height] = film.size;
	const header = document.getElementById("watch-header")?.dataset;
	const preview = header?.startChapter !== undefined;
	const first = preview ? scenes[Number(header.startChapter) - 1] : undefined;
	if (
		preview &&
		(first?.name !== header.chapterName ||
			first?.from !== Number(header.chapterFrom))
	)
		throw new Error(
			"章の一覧と再生データが一致しません。映像の再生データを更新してください。",
		);
	const start = first?.from ?? 0;
	const sound = document.querySelector("audio");
	const wait = waiting(3);
	wait.show(0, "舞台と素材を準備中…");
	await paint();
	let renderer: WebGLRenderer | undefined;
	const shot = await film.create({
		// (Some are drawn without one.)
		get renderer() {
			if (renderer) return renderer;
			renderer = new WebGLRenderer({
				antialias: true,
				powerPreference: "high-performance",
			});
			renderer.setSize(width, height, false);
			renderer.domElement.addEventListener("webglcontextlost", () => {
				sound?.pause();
				window.playbackFailed(
					"絵を描く装置が使えなくなりました。画面を開き直してください。",
				);
			});
			return renderer;
		},
		width,
		height,
		seed,
	});
	await shot.prepare?.((done) =>
		wait.show(done, "舞台と素材を準備中…", `${Math.floor(done * 100)}%`),
	);
	if (sound) {
		wait.show(1, "音声を読み込み中…");
		await loaded(sound);
	}
	const canvas = shot.canvas ?? renderer!.domElement;
	const picture = element("picture");
	picture.prepend(canvas);
	fitted();

	const last = Math.ceil(duration * fps - 1e-6) - 1;
	let shown = -1;
	let drawing: Promise<void> | undefined;
	function draw(second: number) {
		if (drawing) return false;
		const frame = Math.min(last, Math.floor(second * fps + 1e-4));
		if (frame === shown) return true;
		shown = frame;
		const drawn = shot.draw({ frame, time: frame / fps });
		// A synchronous draw in a JSON film can return its canvas.
		if (drawn instanceof Promise)
			drawing = drawn.catch(failed).finally(() => {
				drawing = undefined;
			});
		return true;
	}
	wait.show(2, "最初の映像を描画中…");
	await paint();
	draw(start);
	await drawing;

	const listed: Listed[] = scenes.map(({ name, from, lines }, i) => ({
		id: String(i + 1),
		title: name,
		from,
		rows: lines.map(({ who, text, from, to, opening }, j) => {
			const said = (words: string) => `${who || "語り"}「${words}」`;
			return {
				id: `${i + 1}-${j + 1}`,
				text: said(text),
				opening: opening && {
					text: said(opening.text),
					// Match the first frame on which the answer can appear.
					until: Math.ceil(opening.until * fps - 1e-6) / fps,
				},
				from,
				to,
			};
		}),
	}));
	const clock = sound
		? clockOf(
				sound,
				duration,
				scenes.flatMap(({ lines }) => lines),
			)
		: createClock(
				listed.map(({ id, from, rows }, i) => ({
					scene: id,
					from,
					to: scenes[i]!.to,
					events: rows.map((row) => ({ ...row, beat: row.id })),
					words: rows,
				})),
			);
	const player = controls({
		clock,
		scenes: listed,
		revealOnCue,
		// (What is heard is the clock.)
		listen() {},
		draw,
		dialogue: film.dialogueCaptions
			? (on) => {
					if (on) delete canvas.dataset.dialogue;
					else canvas.dataset.dialogue = "off";
					shown = -1;
					player.changed();
				}
			: undefined,
		ready: wait.ready,
	});
	if (preview) {
		clock.to(start, now());
		player.run();
		return;
	}
	if (sound)
		heardWith(
			toggle("音", (on) => {
				sound.muted = !on;
			}),
		);
	player.movie(async (burn) => {
		await drawing;
		const previous = canvas.dataset.dialogue;
		if (burn) delete canvas.dataset.dialogue;
		else canvas.dataset.dialogue = "record";
		return {
			canvas,
			fps,
			duration,
			async draw(frame) {
				delete canvas.dataset.dialogueText;
				await shot.draw({ frame, time: frame / fps });
				return canvas.dataset.dialogueText;
			},
			...(sound && { sound: () => samplesOf(sound) }),
			restore() {
				if (previous === undefined) delete canvas.dataset.dialogue;
				else canvas.dataset.dialogue = previous;
				delete canvas.dataset.dialogueText;
				shown = -1;
			},
		};
	}, film.dialogueCaptions === true);
	player.run();
}
function failed(error: unknown) {
	document.querySelector("audio")?.pause();
	window.playbackFailed(`描けませんでした：${String(error)}`);
	console.error(error);
}
export function play(film: Film, episode: Episode) {
	element("second").dataset.thumbnailAt = episode.titleAt.toFixed(2);
	return open(film, episode).catch(failed);
}
