/** Draws a work, and goes on drawing while React does what it will. */
import { WebGLRenderer } from "three";
import {
	cuesOf,
	lulls,
	namesIn,
	playedAt,
	registered,
	timingOf,
	type Judgement,
	type Track,
} from "@shared/play";
import {
	createCaptions,
	createFeet,
	createMakers,
	createShow,
	people,
	readModel,
	watched,
	type Show,
	type Shown,
} from "@shared/stage";
import type { Host, Playing } from "../host";
import { type ChatSource, takeChatAudio } from "../../chat/audio";
import { chatEffectQueue } from "../../chat/effects";
import { beforeSpeech, chatSpeechQueue } from "../../chat/speech";
import { openSounding, type Sounding } from "./sounding";

/** More points across than Full HD has are not worth their time. */
const MOST = 1920;
const now = () => performance.now() / 1000;

async function modelOf() {
	const answer = await fetch(people);
	if (!answer.ok) throw new Error(`${people.pathname}: ${answer.status}`);
	return readModel(new Uint8Array(await answer.arrayBuffer()));
}

/** Nothing if there is no graphics card to draw with: a work can be written without seeing it. */
function rendererOf() {
	try {
		return new WebGLRenderer({
			antialias: true,
			powerPreference: "high-performance",
		});
	} catch (error) {
		console.error(error);
		return undefined;
	}
}

type ChatAudio = {
	enabled: () => boolean;
	subscribe: (listener: () => void) => () => void;
	read: (
		revision: ChatSource,
		event: string,
		signal: AbortSignal,
	) => Promise<ArrayBuffer>;
	readEffect: (
		revision: ChatSource,
		target: string,
		signal: AbortSignal,
	) => Promise<ArrayBuffer>;
};

export function openHost(chat?: ChatAudio): Host {
	let reservedAudio = chat ? takeChatAudio() : undefined;
	const element = document.createElement("div");
	element.className = "picture";
	const renderer = rendererOf();
	let named: (name: string) => string = (name) => name;
	const captions = createCaptions((who) => named(who));
	if (renderer)
		element.append(
			renderer.domElement,
			captions.element,
			captions.transcript,
			captions.gloss,
		);

	let state: Playing = {
		state: renderer ? "making" : "failed",
		playing: false,
		second: 0,
		seconds: 0,
		speed: 1,
		scenes: [],
		events: [],
		marks: [],
		times: new Map(),
		lulls: [],
		tables: [],
		cues: [],
		heard: {
			voice: chat?.enabled() ?? true,
			effect: chat?.enabled() ?? true,
			music: chat?.enabled() ?? true,
		},
		came: 0,
	};
	const listeners = new Set<() => void>();
	function set(next: Partial<Playing>) {
		state = { ...state, ...next };
		for (const listener of listeners) listener();
	}

	let show: Show | undefined;
	let work: Judgement | undefined;
	let track: Track | undefined;
	let baseTrack: Track | undefined;
	let decoded: ReadonlyMap<string, AudioBuffer> | undefined;
	const included = new Set<string>();
	let audioTurn = 0;
	let audioLimit: number | undefined;
	let waitingEffect: string | undefined;
	let preparedLimit:
		| { turn: number; second: number | undefined; effect: string | undefined }
		| undefined;
	let alignAudio = false;
	let askedToHear = false;
	let starting: string | undefined;
	let audioBlocked = false;
	let speechWords: ReturnType<Show["tables"]>[number]["words"] = [];
	const speech =
		chat &&
		chatSpeechQueue(chat.read, (event) => {
			const line = speechWords.find((word) => word.event === event);
			if (event && speech?.has(event) && (!line || line.from >= at())) {
				included.add(event);
				refreshSpeech();
			} else if (show) hearMix();
		});
	const effects =
		chat &&
		chatEffectQueue(chat.readEffect, () => {
			if (show && !closed) hearMix();
		});
	/** There once something is to be heard. */
	let sounding: Sounding | undefined;
	let feet: ReturnType<typeof createFeet> | undefined;
	/** It plays only up to here. */
	let until: number | undefined;
	/** The picture is another though its second is the same. */
	let changed = true;
	/** It was playing when something had to be made first. */
	let waits = false;
	/** It is to be played as soon as it can be seen. */
	let wished = false;
	let last: Shown | undefined;
	let closed = false;
	let frame = 0;
	/** No picture tells what is to be heard any more. */
	const hush = () => {
		until = undefined;
		sounding?.follow(0, false, 1);
	};
	const failed = (error: unknown) => {
		if (closed) return;
		cancelAnimationFrame(frame);
		hush();
		set({ state: "failed", playing: false });
		console.error(error);
	};

	function fit() {
		const { clientWidth: width, clientHeight: height } = element;
		if (!width || !height) return;
		const pixels = Math.min(devicePixelRatio, MOST / width);
		show?.resize(width, height, pixels);
		captions.fit(width, height, pixels);
		changed = true;
	}
	const room = new ResizeObserver(fit);
	const at = () => show?.clock.at(now()) ?? 0;
	function audio() {
		if (!sounding) {
			sounding = openSounding(
				() => set({ came: state.came + 1 }),
				reservedAudio,
			);
			reservedAudio = undefined;
			for (const kind of ["voice", "effect", "music"] as const)
				sounding.let(kind, state.heard[kind]);
		}
		return sounding;
	}
	function wakeAudio() {
		if (chat?.enabled()) audio().wake();
	}
	function limitAudio(next: number | undefined, effect?: string) {
		preparedLimit = undefined;
		audioLimit = next;
		waitingEffect = effect;
		show?.clock.limit(next, now());
	}
	function refreshSpeech() {
		if (!speech) return;
		({ track, decoded } = speech.track(baseTrack, included));
		if (work && show) {
			show.retime(work, now());
			updateTables();
		}
	}
	function cancelSpeech() {
		if (!speech) return;
		askedToHear = audioBlocked = false;
		alignAudio = false;
		starting = undefined;
		audioTurn++;
		speech.cancel();
		effects?.cancel();
		limitAudio(undefined);
		if (state.speech || state.effect)
			set({ speech: undefined, effect: undefined });
	}
	const unlisten = chat?.subscribe(() => {
		const hear = chat.enabled();
		for (const kind of ["voice", "effect", "music"] as const)
			sounding?.let(kind, hear);
		set({ heard: { voice: hear, effect: hear, music: hear } });
		if (hear) {
			wakeAudio();
			if (show && !document.hidden && show.clock.playing(now())) {
				askedToHear = true;
				hearMix();
			}
		} else {
			if (state.speech === "waiting" || state.speech === "blocked") stop();
			else cancelSpeech();
			if (show) hearMix();
		}
	});

	/** Finds out what is heard when, and has it heard so. */
	function hearMix() {
		const mix =
			track && effects ? effects.mix(track, decoded) : { track, decoded };
		const cues =
			mix.track && work
				? cuesOf(show!.tables(), mix.track, feet!(work.work))
				: [];
		set({ cues });
		if (!speech) {
			if (sounding || cues.length) void audio().put(track?.clips ?? {}, cues);
			return;
		}
		const stamp = ++audioTurn;
		const position = at();
		const boundary = askedToHear
			? speech.boundary(speechWords, position)
			: undefined;
		const effect = askedToHear ? effects?.boundary(position) : undefined;
		const earliest = Math.min(
			boundary?.from ?? Infinity,
			effect?.hold ?? Infinity,
		);
		const gate = Number.isFinite(earliest)
			? Math.max(position, earliest - 0.001)
			: undefined;
		const first = starting !== undefined && boundary?.event === starting;
		if (!first) starting = undefined;
		const blocked =
			askedToHear &&
			!!(boundary || effect || cues.some(({ kind }) => kind !== "music")) &&
			audio().state() !== "running";
		audioBlocked = blocked;
		const next = first || blocked ? position : gate;
		const waitsForEffect =
			effect &&
			!blocked &&
			effect.hold <= (boundary?.from ?? Infinity) &&
			(!first || effect.hold <= position + 0.001)
				? effect.cue.target
				: undefined;
		if (next !== undefined && (audioLimit === undefined || next < audioLimit))
			limitAudio(next, waitsForEffect);
		if (!sounding && !cues.length) {
			limitAudio(next, waitsForEffect);
			return;
		}
		// Advance the clock's limit only after the corresponding audio schedule is in place.
		void audio()
			.put(mix.track?.clips ?? {}, beforeSpeech(cues, gate), mix.decoded)
			.then(() => {
				if (stamp === audioTurn && !closed)
					preparedLimit = { turn: stamp, second: next, effect: waitsForEffect };
			})
			.catch(failed);
	}
	function begin(judged: Judgement) {
		named = namesIn(judged.work);
		// (Whoever speaks may have another name now.)
		captions.show(undefined);
		// (Whatever is not new in it can be drawn at once.)
		show!
			.put(judged, now())
			.then(() => (changed = true))
			.catch(failed);
		updateTables();
	}
	function updateTables() {
		changed = true;
		const tables = show!.tables();
		if (speech) speechWords = tables.flatMap((table) => table.words);
		effects?.plan(tables);
		set({
			seconds: show!.clock.seconds(),
			scenes: tables.map(({ from }) => ({ from })),
			times: new Map(
				tables.flatMap(({ events }) =>
					events.map(({ id, from, to }) => [id, { from, to }]),
				),
			),
			lulls: lulls(tables),
			tables,
		});
		hearMix();
	}

	function draw() {
		frame = requestAnimationFrame(draw);
		if (!show || state.state === "lost") return;
		const { clock } = show;
		if (preparedLimit?.turn === audioTurn) {
			const { second, effect } = preparedLimit;
			if (
				audioLimit !== undefined &&
				at() >= audioLimit &&
				(second === undefined || second > audioLimit)
			)
				alignAudio = true;
			limitAudio(second, effect);
		}
		const second = clock.at(now());
		if (speech && askedToHear && !document.hidden) {
			speech.warm(speechWords, second, clock.speed(), audio().decode);
			effects?.warm(second, clock.speed(), audio().decode, at, speech.busy());
			if (audioBlocked && audio().state() === "running") hearMix();
			const waiting = audioLimit !== undefined && second >= audioLimit;
			effects?.wait(
				waiting && state.state === "ready" ? waitingEffect : undefined,
				now(),
			);
			const effect =
				waiting && waitingEffect
					? "waiting"
					: effects?.failed()
						? "failed"
						: undefined;
			const next = audioBlocked
				? "blocked"
				: waiting
					? "waiting"
					: speech.failed()
						? "failed"
						: undefined;
			if (state.speech !== next || state.effect !== effect)
				set({ speech: next, effect });
		}
		if (until !== undefined && second >= until) {
			until = undefined;
			clock.stop(now());
		}
		const playing = clock.playing(now());
		const heard = (goes: boolean) => {
			sounding?.follow(second, goes, clock.speed(), goes && alignAudio);
			if (goes) alignAudio = false;
		};
		if (!changed && last?.second === second) {
			heard(playing);
			if (state.playing !== playing) set({ playing });
			return;
		}
		const drawn = show.draw(second);
		if (!drawn) {
			heard(false);
			// What is being made is waited for.
			if (playing) {
				clock.stop(now());
				waits = true;
			}
			const without = show.tables().length === 0;
			if (without) captions.show(undefined);
			const next = without ? "empty" : "making";
			if (state.state !== next)
				set({ state: next, playing: false, events: [], marks: [] });
			return;
		}
		if (waits) {
			waits = false;
			clock.play(now());
		}
		heard(clock.playing(now()));
		const { scene, table, shot } = drawn;
		captions.show(scene.words);
		const events = table.events.flatMap(({ id, from, to }) =>
			from <= second && second < to ? [id] : [],
		);
		const moved =
			changed || last?.shot !== shot || last.table.scene !== table.scene;
		last = drawn;
		changed = false;
		set({
			state: "ready",
			playing: clock.playing(now()),
			second,
			scene: table.scene,
			// (With another scene it is as the work has it again.)
			shot: show.view.chosen(),
			events: events.join() === state.events.join() ? state.events : events,
			...(moved && { marks: show.marks() }),
		});
	}

	async function open(renderer: WebGLRenderer) {
		const model = await modelOf();
		if (closed) return;
		const actors = createMakers(model);
		const { makers, stage } = watched(actors);
		feet = createFeet(actors.built, stage);
		// The first show otherwise makes every face and costume in one long task.
		// Between people the script can be edited, or the editor closed altogether.
		const first = work;
		for (const { id, person } of first?.work.cast ?? []) {
			await new Promise<void>((resolve) => setTimeout(resolve, 0));
			if (closed) return;
			if (work !== first) break;
			if (first?.scenes.some(({ opening }) => opening?.people.has(id)))
				actors.prepareFace(person);
			else actors.body(person);
		}
		show = createShow({
			renderer,
			registered,
			makers,
			feet,
			// (With another work it is another.)
			saying: (...line) =>
				timingOf(track ?? { clips: {}, voices: [] }).saying(...line),
			lost() {
				hush();
				set({ state: "lost", playing: false });
			},
		});
		show.clock.hasten(state.speed, now());
		fit();
		if (work) begin(work);
		if (wished) play();
		draw();
	}
	function play() {
		const continuing = askedToHear;
		wished = !show || document.hidden;
		wakeAudio();
		if (speech && chat?.enabled() && !document.hidden) {
			askedToHear = true;
			if (!show) speech.warm([], 0, 1, audio().decode);
		}
		if (!show || wished) return;
		const { clock } = show;
		if (!clock.seconds()) return;
		until = undefined;
		sounding?.wake();
		const replay = clock.at(now()) >= clock.seconds();
		if (replay) clock.to(0, now());
		if (speech && askedToHear) {
			const position = at();
			if (replay || !continuing) effects?.seek(position);
			const table = show.tables().find(({ to }) => position < to);
			starting = table?.words.find(({ to }) => position < to)?.event;
			speech.warm(speechWords, position, clock.speed(), audio().decode, true);
			for (const word of speechWords)
				if (word.to > position && speech.has(word.event))
					included.add(word.event);
			refreshSpeech();
		}
		clock.play(now());
	}
	function stop() {
		waits = wished = false;
		until = undefined;
		show?.clock.stop(now());
		sounding?.follow(at(), false, state.speed);
		cancelSpeech();
	}
	function seeked() {
		if (!speech || !show) return;
		starting = undefined;
		speech.cancel();
		limitAudio(undefined);
		const position = at();
		sounding?.follow(position, false, state.speed);
		const word = speechWords.find(
			({ from, to }) => from < position && position < to,
		);
		if (word && askedToHear) show.clock.again(word.event, now());
		effects?.seek(at());
		for (const word of speechWords)
			if (word.to > position && speech.has(word.event))
				included.add(word.event);
		refreshSpeech();
	}
	if (renderer) open(renderer).catch(failed);
	// Nobody watches a page that is not to be seen.
	const seen = () => {
		if (!show) return;
		if (!document.hidden) {
			if (wished) play();
			return;
		}
		show.clock.stop(now());
		cancelSpeech();
		hush();
	};
	document.addEventListener("visibilitychange", seen);

	return {
		mount(place) {
			place.append(element);
			room.observe(element);
			return () => {
				room.unobserve(element);
				element.remove();
			};
		},
		now: () => state,
		subscribe(listener) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		put(judged, heard, revision, cues = []) {
			if (speech && revision !== undefined) {
				if (work) stop();
				included.clear();
				speech.put(judged.work, revision);
				effects?.put(revision, cues);
				baseTrack = heard;
				({ track, decoded } = speech.track(baseTrack, included));
				heard = track;
			}
			[work, track] = [judged, heard];
			if (show && state.state !== "failed") begin(judged);
		},
		play,
		stop,
		wakeAudio,
		to(second) {
			until = undefined;
			show?.clock.to(second, now());
			seeked();
		},
		listen(from, to) {
			if (!show) return;
			sounding?.wake();
			show.clock.to(from, now());
			show.clock.play(now());
			until = to;
		},
		let(kind, heard) {
			sounding?.let(kind, heard);
			set({ heard: { ...state.heard, [kind]: heard } });
		},
		wave: (clip) => sounding?.wave(clip),
		again(event) {
			until = undefined;
			if (state.times.has(event)) show?.clock.again(event, now());
			seeked();
		},
		hasten(speed) {
			show?.clock.hasten(speed, now());
			set({ speed });
		},
		see(shot) {
			if (!show) return;
			if (shot === undefined) show.view.giveBack();
			else show.view.choose(shot);
			changed = true;
			set({ shot });
		},
		obey(order) {
			if (speech && (order.do === "go" || order.do === "stop")) {
				if (!show?.clock.seconds()) return false;
				if (order.do === "go") play();
				else stop();
				return true;
			}
			if (!show?.obey(order, now())) return false;
			until = undefined;
			sounding?.wake();
			changed = true;
			set({ speed: show.clock.speed() });
			if (
				order.do === "again" ||
				order.do === "begin" ||
				order.do === "scene"
			) {
				askedToHear = !!chat?.enabled();
				seeked();
			}
			return true;
		},
		hold() {
			if (!show) return {};
			const { clock } = show;
			const played = playedAt(show.tables(), clock.at(now()));
			clock.hold(now());
			return { played, shot: last?.shot };
		},
		release: () => show?.clock.release(now()),
		close() {
			closed = true;
			speech?.cancel();
			effects?.cancel();
			unlisten?.();
			void reservedAudio?.close().catch(() => {});
			cancelAnimationFrame(frame);
			room.disconnect();
			document.removeEventListener("visibilitychange", seen);
			sounding?.close();
			show?.dispose();
			renderer?.dispose();
			// (A browser lets only so many of these be.)
			renderer?.forceContextLoss();
		},
	};
}
