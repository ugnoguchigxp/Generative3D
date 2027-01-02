/** Plays a script in the shared theater or the Studio preview. */
import { Group, WebGLRenderer } from "three";
import { check, lulls, sceneAt, type Judgement, withOwn } from "../../src/play";
import {
	createShow,
	createSound,
	type Cue,
	cuesOf,
	type Show,
	type Shown,
	type ShowPreparation,
	type Sound,
	type StageDrawn,
	timingOf,
	type Track,
} from "../../src/player";
import { speechFor } from "../../src/player/sound";
import { readModel } from "../../src/people";
import { createCaptions, spokenText } from "./captions";
import { captureOf } from "./capture";
import {
	controls,
	element,
	fitted,
	heardWith,
	toggle,
	line,
	now,
	paint,
	waiting,
} from "./controls";
import { createFeet, watched } from "./hearing";
import {
	calledIn,
	nameOf,
	namesIn,
	told,
	wrong,
	type NameOf,
} from "./japanese";
import { createMakers } from "./makers";
import { registered } from "./registered";

/** What a test asks of the page. */
export type PlayPage = {
	judged: Judgement;
	show: Show;
	renderer: WebGLRenderer;
	sceneAt: typeof sceneAt;
	/** Another show of the same work, with people and things of its own on the same ground; it draws nothing. */
	another(): Promise<{ show: Show; stage(name: string): StageDrawn }>;
	/** What was drawn last on the screen. */
	shown(): Shown | undefined;
	/** A stage that the work is played on, by its name. */
	stage(name: string): StageDrawn;
	/** Where everything is that can be seen of the people and the things, down to the last stick. */
	placed(stage: StageDrawn): number[];
	/** What is heard, if anything is. */
	heard?: { sound: Sound; cues: readonly Cue[]; context: AudioContext };
};
declare global {
	interface Window {
		play?: PlayPage;
		capture?: ReturnType<typeof captureOf>;
	}
}

/** What the wait says of each phase of the preparation. */
function playbackProgress(clips: number, named: NameOf) {
	const picture = clips > 0 ? 4 : 3;
	const { show, ready } = waiting(picture + 1);
	return {
		prepare(progress: ShowPreparation) {
			const part = progress.done / progress.total;
			if (progress.phase === "motion") {
				show(
					2 + part,
					"動きを用意中…",
					`${progress.done} / ${progress.total} 件`,
				);
			} else {
				const { shots, stage } = progress;
				show(
					1 + part,
					`舞台「${named(stage)}」を準備中…`,
					shots && shots.total > 0
						? `${shots.done} / ${shots.total} ショット`
						: "素材を読み込み中…",
				);
			}
		},
		audio(done: number) {
			show(
				3 + done / clips,
				"音声を読み込み中…",
				`${done} / ${clips} ファイル`,
			);
		},
		picture: () => show(picture, "最初の映像を描画中…"),
		ready,
	};
}

/** What is known of people, once it has been unpacked. */
const model = (async () => {
	const input = element("model");
	const bytes = Uint8Array.fromBase64(input.textContent.trim());
	if (input.dataset.raw) return readModel(bytes);
	const whole = new Response(
		new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
	);
	return readModel(new Uint8Array(await whole.arrayBuffer()));
})();
/** Those who make what is seen. */
const makers = model.then(createMakers);
/** The ground of a stage, with nobody on it and nothing to see. */
function groundOf({ groundAt, waterAt }: StageDrawn): StageDrawn {
	const actors = new Group();
	return {
		actors,
		air: new Group(),
		groundAt,
		waterAt,
		prepare: async () => {},
		resize() {},
		// (To draw them would settle where each part of them is; so does this.)
		draw: () => actors.updateMatrixWorld(true),
		dispose() {},
	};
}
function placed({ actors }: StageDrawn) {
	const out: number[] = [];
	for (const object of actors.children)
		object.traverseVisible(({ matrixWorld }) =>
			out.push(...matrixWorld.elements),
		);
	return out;
}
/** What is heard of a work that is shown, with what one chooses of it. */
async function hearing(
	track: Track,
	show: Show,
	work: Judgement["work"],
	stage: (name: string) => StageDrawn,
	loaded?: (done: number) => void,
) {
	const feet = createFeet(await model, stage);
	const cues = cuesOf(show.tables(), track, feet(work));
	const context = new AudioContext();
	const sound = await createSound(context, track.clips, cues, loaded);
	const sync = speechFor(track, sound.clip);
	await sync(show.tables());
	const kind = (label: string, kind: Cue["kind"]) =>
		toggle(label, (on) => sound.let(kind, on));
	const many = Math.max(
		0,
		...Object.values(track.scenes).map(({ music }) => music.length),
	);
	const piece = document.createElement("select");
	piece.ariaLabel = "BGM";
	piece.append(
		new Option("BGM なし", ""),
		...Array.from(
			{ length: many },
			(_, i) => new Option(many > 1 ? `BGM ${i + 1}` : "BGM あり", String(i)),
		),
	);
	const choose = () =>
		sound.choose(piece.value === "" ? undefined : Number(piece.value));
	piece.addEventListener("change", choose);
	piece.value = many ? "0" : "";
	choose();
	heardWith(kind("声", "voice"), kind("効果音", "effect"), piece);
	return { sound, cues, context, sync };
}

/** Plays the work with buttons round it. */
async function play(judged: Judgement) {
	const { work } = judged;
	const named = namesIn(work);
	document.title = work.title || "シアター";
	const picture = element("picture");
	const renderer = new WebGLRenderer({
		antialias: true,
		powerPreference: "high-performance",
	});
	picture.prepend(renderer.domElement);
	const captions = createCaptions(named);
	picture.append(captions.element, captions.transcript);
	const { makers: all, stage } = watched(await makers);
	const track = JSON.parse(element("track").textContent) as Track | null;
	const show = createShow({
		renderer,
		registered,
		makers: all,
		...(track && timingOf(track)),
		feet: createFeet(await model, stage),
		lost() {
			show.clock.stop(now());
			window.playbackFailed(
				"絵を描く装置が使えなくなりました。画面を開き直してください。",
			);
		},
	});
	const { clock } = show;
	if (document.getElementById("capture-mode")) {
		await show.put(judged, 0);
		if (track) await speechFor(track)(show.tables());
		const cues = track
			? cuesOf(show.tables(), track, createFeet(await model, stage)(work))
			: [];
		window.capture = captureOf(show, renderer.domElement, track, cues, named);
		return;
	}
	const clips = Object.keys(track?.clips ?? {}).length;
	const progress = playbackProgress(clips, named);

	let player: ReturnType<typeof controls> | undefined;
	const fit = fitted((width, height, room) => {
		// Use the right margin first. A narrow picture leaves the note above the replay list.
		picture.style.setProperty("--gutter", `${(room - width) / 2}px`);
		const beside = width >= 720 ? picture : element("side");
		if (captions.gloss.parentElement !== beside) beside.prepend(captions.gloss);
		// (More points than Full HD has are not worth their time.)
		const pixels = Math.min(devicePixelRatio, 1920 / width);
		show.resize(width, height, pixels);
		captions.fit(width, height, pixels);
		player?.changed();
	});
	await show.put(judged, now(), progress.prepare);
	if (picture.hidden) return;
	if (show.tables().length === 0) {
		window.playbackFailed("上演できる場面がありません。");
		return;
	}
	if (clips > 0) {
		progress.audio(0);
		await paint();
	}
	const heard = track
		? await hearing(
				track,
				show,
				work,
				stage,
				clips > 0 ? progress.audio : undefined,
			)
		: undefined;
	if (picture.hidden) return;
	const listen = (t = now()) =>
		heard?.sound.follow(clock.at(t), clock.playing(t), clock.speed());
	if (heard)
		addEventListener("click", () => heard.sound.wake(), { capture: true });

	const { stages } = withOwn(work, registered);
	const scenes = show.tables().map(({ scene, from, events }) => {
		const { title, beats } = work.scenes.find(({ id }) => id === scene)!;
		const written = new Map(
			beats.flatMap(({ events }) => events.map((event) => [event.id, event])),
		);
		// (A voice may be heard later than what is written after it. How it is filmed is nothing to look for.)
		const inTurn = events
			.filter(({ id }) => written.get(id)!.do !== "shot")
			.toSorted((a, b) => a.from - b.from);
		return {
			id: scene,
			title,
			from,
			rows: inTurn.map(({ id, from, to }) => ({
				id,
				from,
				to,
				text: told(written.get(id)!, named),
			})),
		};
	});
	for (const [id, { like }] of Object.entries(work.stages ?? {})) {
		const { instead } = stages[id]!;
		if (!instead) continue;
		const { valueOf: called, wordOf: word } = calledIn(like);
		const all = Object.entries(instead).map(
			([value, it]) =>
				`${called(value)} ${typeof it === "number" ? it : word(value, it)}`,
		);
		const made = document.createElement("p");
		made.textContent = `注意：舞台「${named(id)}」は、頼みどおりでは場所が足りません。次の値で作りました：${all.join("、")}`;
		element("notes").append(made);
	}
	element("notes").append(
		...lulls(show.tables()).map(({ from, to }) => {
			const made = document.createElement("p");
			made.textContent = `注意：${from.toFixed(1)}秒から${(to - from).toFixed(1)}秒の間、誰も話さず、動きません。`;
			return made;
		}),
	);

	let last: Shown | undefined;
	const preview = document.getElementById("watch-header")?.dataset.startScene;
	const opening = scenes.find((scene) => scene.id === preview);
	const overview = opening && document.createElement("button");
	const showWide = (id: string) => {
		const scene = work.scenes.find((s) => s.id === id);
		if (scene) show.view.choose(stages[scene.stage]!.opening);
	};
	if (opening && overview) {
		clock.to(opening.from, now());
		showWide(opening.id);
		overview.type = "button";
		overview.textContent = "全景";
		overview.onclick = () => {
			if (show.view.chosen()) show.view.giveBack();
			else showWide(last?.table.scene ?? opening.id);
			player?.changed();
		};
		element("bar").append(overview);
	}
	player = controls({
		clock,
		scenes,
		listen,
		draw(second) {
			const drawn = show.draw(second);
			if (!drawn) return false;
			last = drawn;
			if (overview) overview.ariaPressed = String(!!show.view.chosen());
			captions.show(drawn.scene.words);
			return true;
		},
		dialogue: captions.dialogue,
		ready: progress.ready,
	});
	if (!preview && work.ends?.note && !document.querySelector(".watch-video")) {
		player.movie((burn) => {
			const capture = captureOf(
				show,
				renderer.domElement,
				track,
				heard?.cues ?? [],
				named,
			);
			const { canvas } = capture;
			canvas.width = 1920;
			canvas.height = 1080;
			const seconds = clock.seconds();
			return {
				canvas,
				duration: seconds,
				fps: 30,
				draw(frame) {
					const drawn = capture.paint(
						frame / 30,
						canvas.width,
						canvas.height,
						burn,
					);
					if (!burn) return spokenText(drawn.scene.words, named);
				},
				...(capture.hasSound && {
					sound: () => capture.soundBuffer(Math.ceil(seconds * 48000)),
				}),
				restore: fit,
			};
		});
	}
	progress.picture();
	await paint();
	player.run();
	window.play = {
		judged,
		show,
		renderer,
		sceneAt,
		async another() {
			const own = watched(await makers, (name) => groundOf(stage(name)));
			const other = createShow({
				renderer,
				registered,
				makers: own.makers,
				...(track && timingOf(track)),
			});
			await other.put(judged, 0);
			await heard?.sync(other.tables());
			return { show: other, stage: own.stage };
		},
		shown: () => last,
		stage,
		placed,
		...(heard && { heard }),
	};
	// (Nothing could be heard yet: that takes somebody who presses a button.)
	if (!preview && !document.hidden && !heard) clock.play(now());
}

const judged = check(JSON.parse(element("work").textContent), registered);
if (judged.work && !judged.faults.length)
	play(judged).catch((error: unknown) => {
		window.playbackFailed(`描けませんでした：${String(error)}`);
		throw error;
	});
else {
	const named = judged.work ? namesIn(judged.work) : nameOf;
	element("wait").hidden = true;
	element("faults").hidden = false;
	element("faults")
		.querySelector("ol")!
		.append(
			...judged.faults.map((fault) =>
				line(`${fault.of ? `${fault.of}：` : ""}${wrong(fault, named)}`),
			),
		);
}
