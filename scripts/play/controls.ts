/**
 * The one player of every episode, on its one page (./page.html): the wait, the buttons and the list of what can be
 * seen again, round a picture. It knows neither how that is drawn nor how it is heard: ./page.ts plays a script with
 * it, and ../../film/player.ts a film.
 */
import { sceneFrom } from "../../src/play/finding";
import type { Clock } from "../../src/player/clock";
import { type Movie, videoButton } from "./export";
import { speeds } from "./speeds";

declare global {
	interface Window {
		playbackFailed(message: string): void;
	}
}

/** Says which second it is, and goes where the buttons tell it to. */
export type Playhead = Pick<
	Clock,
	"seconds" | "at" | "playing" | "play" | "stop" | "to" | "speed" | "hasten"
>;
/** A scene in the list, and what can be seen again of it, in the order in which it comes. */
export type Listed = {
	id: string;
	title: string;
	from: number;
	rows: readonly {
		id: string;
		text: string;
		opening?: { text: string; until: number };
		from: number;
		to: number;
	}[];
};

export const element = <E extends HTMLElement>(id: string) =>
	document.getElementById(id) as E;
export const now = () => performance.now() / 1000;
export const paint = () => new Promise<void>((resolve) => setTimeout(resolve));
export const button = (label: string, press: () => void) => {
	const made = document.createElement("button");
	made.textContent = label;
	made.addEventListener("click", press);
	return made;
};
export const line = (...inside: (string | Node)[]) => {
	const made = document.createElement("li");
	made.append(...inside);
	return made;
};

/** The bar follows completed work across so many phases of the preparation. */
export function waiting(phases: number) {
	const wait = element("wait");
	const bar = element<HTMLProgressElement>("wait-progress");
	const phase = element("wait-phase");
	const detail = element("wait-detail");
	bar.max = phases;
	return {
		show(value: number, label: string, count = "") {
			if (
				wait.hidden ||
				wait.getAttribute("role") === "alert" ||
				value < bar.value
			)
				return;
			bar.value = value;
			if (phase.textContent !== label) phase.textContent = label;
			detail.textContent = count;
			detail.hidden = !count;
		},
		ready() {
			bar.value = bar.max;
			wait.hidden = true;
		},
	};
}

/** How much wider the picture is than high: the shots are laid out for this. */
const WIDE = 16 / 9;
/** Keeps the picture as large as there is room for. `resized` is told its size, and that of the room. */
export function fitted(
	resized: (width: number, height: number, room: number) => void = () => {},
) {
	const picture = element("picture");
	const room = picture.parentElement!;
	const fit = () => {
		const width = Math.floor(
			Math.min(room.clientWidth, room.clientHeight * WIDE),
		);
		const height = Math.floor(width / WIDE);
		picture.style.width = `${width}px`;
		picture.style.height = `${height}px`;
		resized(width, height, room.clientWidth);
	};
	new ResizeObserver(fit).observe(room);
	fit();
	return fit;
}

/** Puts what is heard beside the buttons. */
export function heardWith(...made: HTMLElement[]) {
	element("heard").append(...made);
	element("heard").hidden = false;
}
/** A toggle button whose initial state is on. */
export function toggle(label: string, set: (on: boolean) => void) {
	const made = button(label, () => {
		const on = made.getAttribute("aria-pressed") !== "true";
		made.setAttribute("aria-pressed", String(on));
		set(on);
	});
	made.setAttribute("aria-pressed", "true");
	return made;
}

/** Seconds for which the list stays where whoever watches has moved it. */
const LEFT_ALONE = 5;
/**
 * Moves a list along with what is played, so that the row it is at stands in the middle. Whoever moves the list
 * themselves looks for something in it: it is left alone for a while, or until they choose a row.
 */
function followed(list: HTMLElement) {
	const calm = matchMedia("(prefers-reduced-motion: reduce)");
	let [at, alone]: [HTMLElement | undefined, number] = [undefined, 0];
	const leave = (seconds: number) => {
		[at, alone] = [undefined, now() + seconds];
	};
	for (const by of ["wheel", "touchmove", "pointerdown", "keydown"])
		list.addEventListener(by, () => leave(LEFT_ALONE), { passive: true });
	list.addEventListener("click", () => leave(0));
	return (row: HTMLElement | undefined) => {
		if (!row || row === at || now() < alone) return;
		at = row;
		const [own, all] = [row, list].map((it) => it.getBoundingClientRect()) as [
			DOMRect,
			DOMRect,
		];
		const top = own.top + own.height / 2 - (all.top + all.height / 2);
		// (Far away it goes at once: all that lies between would only rush by.)
		const smooth = !calm.matches && Math.abs(top) < all.height;
		list.scrollBy({ top, behavior: smooth ? "smooth" : "auto" });
	};
}

/** Lists the scenes, each with a button that plays it, and what is in them. */
function listed(scenes: readonly Listed[], clock: Playhead) {
	const playFrom = (second: number) => () => {
		clock.to(second, now());
		clock.play(now());
	};
	return scenes.flatMap((scene) => {
		const { from } = scene;
		const head = document.createElement("h3");
		const whole = button(scene.title || "（題がありません）", playFrom(from));
		whole.dataset.scene = scene.id;
		head.append(whole);
		const heading = line(head);
		element("events").append(heading);
		const rows = scene.rows.map(({ id, text, from, to, opening }) => {
			const made = button("", playFrom(from));
			const time = document.createElement("span");
			time.textContent = from.toFixed(1);
			const words = document.createElement("span");
			words.textContent = opening?.text ?? text;
			made.append(time, words);
			made.dataset.event = id;
			const item = line(made);
			element("events").append(item);
			return {
				from,
				to,
				made,
				item,
				reveal: opening && { words, text, opening },
			};
		});
		// (The title is where it is at until something is done.)
		return [
			{ from, to: from, made: whole, item: heading, reveal: undefined },
			...rows,
		];
	});
}

export function controls({
	clock,
	scenes,
	revealOnCue = false,
	listen,
	draw: drawn,
	dialogue,
	ready,
}: {
	clock: Playhead;
	scenes: readonly Listed[];
	revealOnCue?: boolean;
	/** Has what is heard go where the clock is. */
	listen(): void;
	/** Draws a second of it, or says that it cannot yet. */
	draw(second: number): boolean;
	/** Shows or hides the dialogue drawn on the picture. */
	dialogue?(on: boolean): void;
	/** The first picture is there. */
	ready(): void;
}) {
	let last: number | undefined;
	/** Each time the picture has to be drawn though the second is the same. */
	let changed = true;
	let exporting = false;
	const start = element<HTMLButtonElement>("start");
	const second = element<HTMLInputElement>("second");
	if (dialogue) element("bar").append(toggle("台詞字幕", dialogue));
	const seconds = clock.seconds();
	second.max = String(seconds);
	start.addEventListener("click", () => {
		const t = now();
		if (clock.playing(t)) clock.stop(t);
		else {
			if (clock.at(t) >= seconds) clock.to(0, t);
			clock.play(t);
		}
	});
	second.addEventListener("input", () => clock.to(Number(second.value), now()));
	const beside = ([1, -1] as const).map((by) => {
		const made = element<HTMLButtonElement>(by > 0 ? "after" : "before");
		const from = (second: number) => sceneFrom(scenes, second, by);
		made.addEventListener("click", () => {
			const t = now();
			clock.to(from(clock.at(t)) ?? clock.at(t), t);
		});
		return { made, from };
	});
	const speed = element<HTMLSelectElement>("speed");
	speed.append(...speeds.map(({ value, label }) => new Option(label, value)));
	speed.value = String(clock.speed());
	speed.addEventListener("change", () =>
		clock.hasten(Number(speed.value), now()),
	);
	// Nobody watches a page that is not to be seen.
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) clock.stop(now());
		// (No picture tells of it any more.)
		listen();
	});
	const follow = followed(element("replay"));
	const rows = listed(scenes, clock);
	let showAll = !revealOnCue;
	if (revealOnCue) {
		const label = document.createElement("label");
		label.className = "show-future";
		const input = document.createElement("input");
		input.type = "checkbox";
		input.autocomplete = "off";
		input.setAttribute("aria-controls", "events");
		label.append(input, "先の台詞も表示");
		element("side").prepend(label);
		input.addEventListener("change", () => {
			showAll = input.checked;
			changed = true;
		});
	}

	function draw() {
		if (exporting) return;
		const t = clock.at(now());
		const goes = clock.playing(now());
		listen();
		start.textContent = goes ? "止める" : t < seconds ? "再生" : "最初から";
		if ((!changed && last === t) || !drawn(t)) return;
		const first = last === undefined;
		changed = false;
		last = t;
		second.value = String(t);
		element("clock").textContent = `${t.toFixed(1)} / ${seconds.toFixed(1)} 秒`;
		for (const { made, from } of beside) made.disabled = from(t) === undefined;
		const latest = rows.findLast(({ from }) => from <= t);
		const going = rows.filter(({ from, to }) => from <= t && t < to);
		// (While nothing is done, what was begun last.)
		const current = going.length ? going : [latest];
		for (const row of rows) {
			// Hide the whole list item, including future chapter titles, on a backward seek too.
			const hidden = !showAll && row.from > t;
			if (row.reveal) {
				const { words, text, opening } = row.reveal;
				const visible = showAll || t >= opening.until ? text : opening.text;
				if (words.textContent !== visible) words.textContent = visible;
			}
			if (row.item.hidden !== hidden) row.item.hidden = hidden;
			row.made.setAttribute("aria-current", String(current.includes(row)));
		}
		follow(latest?.made);
		if (!first) return;
		start.disabled = second.disabled = false;
		ready();
	}
	function run() {
		if (element("picture").hidden) return;
		draw();
		requestAnimationFrame(run);
	}
	return {
		/** The picture is no longer what it was, whatever the second. */
		changed() {
			changed = true;
		},
		/** Draws the first picture, and from then on whatever the clock says. */
		run,
		/** A button that has the browser make a video of it. The picture belongs to that until it is done. */
		movie(
			prepare: (burn: boolean) => Movie | Promise<Movie>,
			selectable = true,
		) {
			videoButton(element("bar"), selectable, async (burn) => {
				clock.stop(now());
				listen();
				exporting = true;
				const restore = () => {
					exporting = false;
					changed = true;
					draw();
				};
				try {
					const movie = await prepare(burn);
					return {
						...movie,
						restore() {
							movie.restore?.();
							restore();
						},
					};
				} catch (error) {
					restore();
					throw error;
				}
			});
		},
	};
}
