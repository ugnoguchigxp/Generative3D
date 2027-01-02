/**
 * Plays what is heard of a work beside its picture. It goes by the work's own clock: told with every picture which
 * second that is, it lets the sounds run on by themselves, and sets them anew only when they are no longer there.
 */
import { voiceMotion } from "../play/speech";
import { SCENE_GAP, type Timetable } from "../play/timetable";
import { saidBy, type Clip, type Cue, type Track } from "./cues";

export type Sound = {
	/** Has the page's sound switched on: a browser lets nobody do so but whoever presses something. */
	wake(): void;
	/** The work is at this second, and goes on so many times as fast, or stands. */
	follow(
		second: number,
		playing: boolean,
		speed: number,
		aligned?: boolean,
	): void;
	/** From now on this kind is heard or not. */
	let(kind: Cue["kind"], heard: boolean): void;
	/** Which piece of music is played, counted from 0; none if it is not said. */
	choose(piece?: number): void;
	/**
	 * From now on this is heard, once what is new in it has been unpacked. What is heard in both goes on as if nothing
	 * had happened.
	 */
	put(clips: Clips, cues: readonly Cue[]): Promise<void>;
	/** What has been unpacked of a clip, to be looked at. */
	clip(name: string): AudioBuffer | undefined;
	/** Seconds that what is heard now is ahead of the second given, while it plays. */
	ahead(second: number): number | undefined;
	dispose(): void;
};

/** Seconds that sound and picture may be apart; nobody notices it below twice as much. */
const APART = 0.04;
/**
 * Seconds that they may come apart by themselves, as what sends the sound out takes longer or shorter: by more, one has
 * gone to another place. Headphones without a wire change it all the time.
 */
const DRIFTS = 0.5;
/** Seconds in which the sounds that are to begin are set up. */
const LEAD = 0.05;
/** Seconds in which what is soft comes and goes, and in which all else does when one goes to another place. */
const SOFT = 1.2;
const QUICK = 0.02;
/**
 * Seconds that a line may have begun before one comes to it, and still be heard from its beginning, so much later:
 * without its first syllable nobody would understand it.
 */
const BEGUN = 0.2;
/** How much of the music is left while somebody speaks, and the seconds in which it gives way. */
const UNDER = 0.45;
const GIVES = 0.25;

/** What is not written down on a page need not be in base64. */
type Clips = Readonly<
	Record<
		string,
		Omit<Clip, "data"> & {
			data: string | Uint8Array<ArrayBuffer> | AudioBuffer;
		}
	>
>;
/** (Of bytes a copy: whoever unpacks them keeps them.) */
const bytesOf = (data: string | Uint8Array<ArrayBuffer>) =>
	typeof data === "string"
		? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer
		: data.slice().buffer;

const decode = (context: BaseAudioContext, data: Clips[string]["data"]) =>
	typeof data === "string" || data instanceof Uint8Array
		? context.decodeAudioData(bytesOf(data))
		: data;

/** Use the player's decoded voices. For a silent frame or capture, decode just the on-stage lines, one at a time. */
export function speechFor(
	track: Track,
	decoded?: (
		name: string,
	) =>
		| Pick<AudioBuffer, "sampleRate" | "numberOfChannels" | "getChannelData">
		| undefined,
) {
	const measured = new Map<string, { levels: string; shapes: string }>();
	return async (tables: readonly Timetable[]) => {
		let offline: OfflineAudioContext | undefined;
		for (const { words } of tables) {
			for (const word of words) {
				if (!word.who) continue;
				const voice = saidBy(track, word.text, word.who, word.event);
				if (!voice) continue;
				const { clip } = voice;
				let speech = measured.get(clip);
				if (speech === undefined) {
					let buffer = decoded?.(clip);
					if (!buffer) {
						offline ??= new OfflineAudioContext(1, 1, 48000);
						buffer = await offline.decodeAudioData(
							bytesOf(track.clips[clip]!.data),
						);
					}
					const channels = [];
					for (let i = 0; i < buffer.numberOfChannels; i++)
						channels.push(buffer.getChannelData(i));
					speech = voiceMotion(channels, buffer.sampleRate);
					measured.set(clip, speech);
				}
				Object.assign(word, speech);
			}
		}
	};
}

/** What is louder than a file can say is bent and not cut off: that would crackle. All below is left as it is. */
const FULL = 0.8;
const bent = Float32Array.from({ length: 2049 }, (_, i) => {
	const it = i / 1024 - 1;
	const over = Math.abs(it) * 2 - FULL;
	return over <= 0
		? it * 2
		: Math.sign(it) * (FULL + (1 - FULL) * Math.tanh(over / (1 - FULL)));
});

/**
 * How much of the music is left at a second of the work: it gives way to whoever speaks, and is silent for what is to
 * be heard alone.
 */
export function musicLeft(
	clips: Clips,
	cues: readonly Cue[],
	second: number,
): number {
	const now = cues.filter(
		({ from, to }) => from - GIVES <= second && second < to,
	);
	if (now.some(({ clip }) => clips[clip]!.alone)) return 0;
	return now.some(({ kind }) => kind === "voice") ? UNDER : 1;
}

/** Two for which this is the same sound the same. */
const heardAs = ({ clip, kind, from, to, piece, loud, scene, fades }: Cue) =>
	[
		clip,
		kind,
		from.toFixed(4),
		to.toFixed(4),
		piece,
		loud,
		scene,
		fades?.toFixed(4),
	].join(" ");

/** Starts a clip with the same level and envelope in playback and in a recorded mix. */
function startCue(
	context: BaseAudioContext,
	cue: Cue,
	buffer: AudioBuffer,
	loop: boolean,
	destination: AudioNode,
	{
		from,
		to,
		into,
		speed,
	}: { from: number; to: number; into: number; speed: number },
) {
	if (!loop && into >= buffer.duration) return;
	const source = context.createBufferSource();
	source.buffer = buffer;
	source.loop = loop;
	source.playbackRate.value = speed;
	const gain = context.createGain();
	const over = (cue.soft ? SOFT : QUICK) / speed;
	const goes = cue.fades === undefined ? over : cue.fades / speed;
	// (Come to while it is going already, it is no louder than it would be by then.)
	const left = cue.fades && into ? Math.min(1, (to - from) / goes) : 1;
	const much = 10 ** ((cue.loud ?? 0) / 20) * left;
	gain.gain.value = much;
	source.connect(gain);
	if (much > 1) {
		const shaper = context.createWaveShaper();
		shaper.curve = bent;
		// The curve reads from -1 to 1 and accounts for this halving.
		const half = context.createGain();
		half.gain.value = 0.5;
		gain.connect(half).connect(shaper).connect(destination);
	} else gain.connect(destination);
	if (cue.soft || into) {
		gain.gain.setValueAtTime(0, from);
		gain.gain.linearRampToValueAtTime(
			much,
			from + (into ? QUICK : Math.min(over, (to - from) / 2)),
		);
	}
	const ends = cue.soft || cue.fades;
	if (ends) {
		gain.gain.setValueAtTime(much, Math.max(from + QUICK, to - goes));
		gain.gain.linearRampToValueAtTime(0, to);
	}
	source.start(from, loop ? into % buffer.duration : into);
	if (ends) source.stop(to);
	return {
		cue,
		source,
		gain,
		from,
		until: from + (buffer.duration - into) / speed,
	};
}

/** Renders the default mix at work time, with no audio device or playback clock. */
export async function mixSound(
	context: OfflineAudioContext,
	clips: Clips,
	cues: readonly Cue[],
	end: number,
) {
	const heard = cues.filter(
		({ kind, piece, from, to }) =>
			(kind !== "music" || piece === 0) && from < end && to > 0,
	);
	const buffers = new Map(
		await Promise.all(
			[...new Set(heard.map(({ clip }) => clip))].map(
				async (name) =>
					[name, await decode(context, clips[name]!.data)] as const,
			),
		),
	);
	const music = context.createGain();
	const out = context.createGain();
	music.connect(out);
	out.connect(context.destination);
	const moments = new Set([0]);
	for (const cue of heard) {
		const { kind, clip, from, to } = cue;
		const began = startCue(
			context,
			cue,
			buffers.get(clip)!,
			!!clips[clip]!.loops,
			kind === "music" ? music : out,
			{ from: Math.max(0, from), to, into: Math.max(0, -from), speed: 1 },
		);
		if (began && (!cue.soft || to > end)) began.source.stop(end);
		if (kind === "voice" || clips[clip]!.alone) {
			moments.add(Math.max(0, from - GIVES));
			moments.add(to);
		}
	}
	let left = 1;
	for (const second of [...moments].sort((a, b) => a - b)) {
		const much = musicLeft(clips, heard, second);
		if (much !== left) music.gain.setTargetAtTime(much, second, GIVES);
		left = much;
	}
	return context.startRendering();
}

export async function createSound(
	context: AudioContext,
	clips: Clips,
	cues: readonly Cue[],
	loaded?: (done: number) => void,
): Promise<Sound> {
	const buffers = new Map<string, AudioBuffer>();
	const unpacked = (clips: Clips, report?: (done: number) => void) => {
		let done = 0;
		return Promise.all(
			Object.entries(clips).map(async ([name, { data }]) => {
				if (!buffers.has(name)) buffers.set(name, await decode(context, data));
				report?.(++done);
			}),
		);
	};
	await unpacked(clips, loaded);
	const kinds = { voice: true, effect: true, music: true };
	const outs = Object.fromEntries(
		Object.keys(kinds).map((kind) => {
			const out = context.createGain();
			out.connect(context.destination);
			return [kind, out];
		}),
	) as Record<Cue["kind"], GainNode>;
	let piece: number | undefined;
	/** `from`: when it begins, by the context's time. */
	type Going = {
		cue: Cue;
		source: AudioBufferSourceNode;
		gain: GainNode;
		from: number;
		until: number;
	};
	let going: Going[] = [];
	/** Counts what has been put: only the last of it need be heard. */
	let turn = 0;
	/** The second of the work that was heard at a time of the context's, and how fast it goes on from there. */
	let since: { second: number; time: number; speed: number } | undefined;

	/** Seconds from when something is sent out until it is heard: much, with some headphones. */
	const late = () => context.outputLatency || context.baseLatency || 0;
	const heard = () =>
		since &&
		since.second + (context.currentTime - late() - since.time) * since.speed;

	function end(some: readonly Going[]) {
		const now = context.currentTime;
		for (const { source, gain } of some) {
			gain.gain.cancelScheduledValues(now);
			gain.gain.setTargetAtTime(0, now, QUICK / 3);
			source.stop(now + QUICK * 2);
		}
	}
	function silence() {
		end(going);
		going = [];
		since = undefined;
	}
	/** From now on what is sent out goes by this second. */
	function from(second: number, speed: number) {
		const time = context.currentTime + LEAD;
		// What is sent out then is heard later still, and the work has gone on meanwhile.
		const first = second + (LEAD + late()) * speed;
		since = { second: first, time, speed };
		return { first, time, speed };
	}
	/** `anew`: one has just come to this second, and has not been hearing what is there. */
	function begin(
		second: number,
		speed: number,
		anew: boolean,
		aligned: boolean,
	) {
		const comes = (cue: Cue) =>
			anew &&
			(cue.kind === "voice" || cue.whole === true) &&
			second - cue.from <= BEGUN;
		const start = from(second, speed);
		// After the show has waited here, preserve the spacing of every newly audible cue.
		add(cues, aligned ? { ...start, first: second } : start, comes);
	}
	/** Whatever has begun is heard to its end as it is: a line that is cut and set anew has lost a word. The rest is set by this second. */
	function shift(second: number, speed: number) {
		const now = context.currentTime;
		const later = going.filter((it) => it.from > now);
		going = going.filter((it) => it.from <= now);
		end(later);
		add(
			later.map(({ cue }) => cue),
			from(second, speed),
			() => true,
		);
	}
	/** Has all of these heard that are not over at the second `first`, which is heard at `time`; `whole` ones from their beginning. */
	function add(
		some: readonly Cue[],
		{ first, time, speed }: { first: number; time: number; speed: number },
		comes: (cue: Cue) => boolean = () => false,
	) {
		const when = (it: number) => time + Math.max(0, it - first) / speed;
		for (const cue of some) {
			if (cue.to <= first) continue;
			if (cue.kind === "music" && cue.piece !== piece) continue;
			const into = comes(cue) ? 0 : Math.max(0, first - cue.from);
			let from = when(cue.from);
			// A line already playing keeps its own clock when output latency changes.
			// Time the break from the end of the decoded buffer, including a seek into it.
			if (cue.kind === "voice") {
				const last = going.findLast(
					(it) => it.cue.kind === "voice" && it.cue.from < cue.from,
				);
				if (last) {
					const gap = cue.scene && cue.scene !== last.cue.scene ? SCENE_GAP : 0;
					from = Math.max(from, last.until + gap / speed);
				}
			}
			const began = startCue(
				context,
				cue,
				buffers.get(cue.clip)!,
				!!clips[cue.clip]!.loops,
				outs[cue.kind],
				{ from, to: when(cue.to), into, speed },
			);
			if (began) going.push(began);
		}
	}
	function level(kind: Cue["kind"], much: number, soon = GIVES) {
		outs[kind].gain.setTargetAtTime(much, context.currentTime, soon);
	}
	return {
		wake() {
			void context.resume();
		},
		follow(second, playing, speed, aligned = false) {
			if (!playing || context.state !== "running") {
				if (since) silence();
				return;
			}
			const now = heard();
			const apart = now === undefined ? Infinity : Math.abs(now - second);
			const fast = Math.max(1, speed);
			if (aligned || since?.speed !== speed || apart > DRIFTS * fast) {
				silence();
				begin(second, speed, apart > BEGUN, aligned);
			} else if (apart > APART * fast) shift(second, speed);
			const heardNow = cues.filter(({ kind }) => kinds[kind]);
			if (kinds.music) level("music", musicLeft(clips, heardNow, second));
		},
		let(kind, is) {
			kinds[kind] = is;
			level(kind, is ? 1 : 0, QUICK);
		},
		choose(other) {
			if (other === piece) return;
			piece = other;
			silence();
		},
		async put(nextClips, nextCues) {
			const mine = ++turn;
			await unpacked(nextClips);
			if (mine !== turn) return;
			for (const name of buffers.keys())
				if (!nextClips[name]) buffers.delete(name);
			[clips, cues] = [nextClips, nextCues];
			if (!since) return;
			const left = new Map(cues.map((cue) => [heardAs(cue), cue]));
			const [stay, go] = [new Array<Going>(), new Array<Going>()];
			for (const it of going) {
				const as = heardAs(it.cue);
				(left.has(as) ? stay : go).push(it);
				left.delete(as);
			}
			end(go);
			going = stay;
			const { speed } = since;
			const time = context.currentTime + LEAD;
			const first = since.second + (time - since.time) * speed;
			add(
				[...left.values()],
				{ first, time, speed },
				(cue) => !!cue.whole && first - cue.from <= BEGUN,
			);
		},
		clip: (name) => buffers.get(name),
		ahead(second) {
			const now = heard();
			return now === undefined ? undefined : now - second;
		},
		dispose() {
			silence();
			void context.close();
		},
	};
}
