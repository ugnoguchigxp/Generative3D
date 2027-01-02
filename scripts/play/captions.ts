/**
 * What is said, written over the picture as the films write it (../../film/caption.ts): here is how it stays to be read
 * on a small picture, and the note beside it that explains a word.
 */
import { captionSize, drawCaption, subtitleText } from "../../film/caption";
import { createSubtitles, phrases, type Words } from "../../src/player/words";
import type { NameOf } from "./japanese";

const UNDER = captionSize.bottom / 1080;
/** Letters lower than this are not to be read: pixels on the page, and of a frame its shorter side. */
const [LOWEST, LOWEST_OF] = [14, 0.034];
const letters = new Intl.Segmenter("ja", { granularity: "grapheme" });

export function spokenText(words: Words | undefined, nameOf: NameOf) {
	return words && !words.credit
		? subtitleText(
				words.text,
				words.who === undefined ? undefined : nameOf(words.who),
			)
		: "";
}

function writing(nameOf: NameOf) {
	return (
		context: CanvasRenderingContext2D,
		{ who, text }: Words,
		grown: number,
	) =>
		drawCaption(context, text, {
			speaker: who === undefined ? undefined : nameOf(who),
			widthRatio: 1 / grown,
		});
}
/** How many times larger they have to be than on a film of that size not to be lower than `least`. */
const grownIn = (width: number, height: number, least: number) =>
	Math.max(
		1,
		least / (captionSize.letter * Math.min(width / 1920, height / 1080)),
	);

/** The words over the picture of the page: a canvas of their own, that is drawn when they change and not with every picture. */
export function createCaptions(nameOf: NameOf) {
	const element = document.createElement("canvas");
	element.className = "words";
	element.ariaHidden = "true";
	Object.assign(element.style, {
		position: "absolute",
		bottom: "0",
		left: "50%",
		translate: "-50%",
		pointerEvents: "none",
	});
	const { element: transcript, gloss, show: read } = createSubtitles(nameOf);
	// The same words remain available to assistive technology.
	Object.assign(transcript.style, {
		position: "absolute",
		width: "1px",
		height: "1px",
		margin: "0",
		overflow: "hidden",
		clipPath: "inset(50%)",
		whiteSpace: "nowrap",
	});
	const context = element.getContext("2d")!;
	const write = writing(nameOf);
	let shown: Words | undefined;
	let grown = 1;
	let dialogue = true;
	const draw = () => {
		context.clearRect(0, 0, element.width, element.height);
		if (shown && (dialogue || shown.credit)) write(context, shown, grown);
	};
	return {
		element,
		transcript,
		gloss,
		dialogue(on: boolean) {
			dialogue = on;
			draw();
		},
		/** `pixels`: of the screen, to one of the page. A small picture has letters as of a larger one, that goes over its sides. */
		fit(width: number, height: number, pixels: number) {
			grown = grownIn(width, height, LOWEST);
			element.style.width = `${width * grown}px`;
			element.style.height = `${height * grown}px`;
			element.width = Math.round(width * grown * pixels);
			element.height = Math.round(height * grown * pixels);
			draw();
		},
		show(words: Words | undefined) {
			if (JSON.stringify(words) === JSON.stringify(shown)) return;
			shown = words;
			read(words);
			draw();
		},
	};
}

/** The rows of the note's meaning, which has no room for many letters: it breaks after a phrase if that is short enough. */
function wrap(context: CanvasRenderingContext2D, text: string, wide: number) {
	const rows: string[] = [];
	let row = "";
	const append = (segment: string) => {
		if (row && context.measureText(row + segment).width > wide) {
			rows.push(row.trimEnd());
			row = segment.trimStart();
		} else row += segment;
	};
	for (const part of phrases(text))
		if (context.measureText(part).width <= wide) append(part);
		else for (const { segment } of letters.segment(part)) append(segment);
	return [...rows, row];
}
function drawGloss(
	context: CanvasRenderingContext2D,
	{ term, meaning }: NonNullable<Words["gloss"]>,
) {
	const { width, height } = context.canvas;
	const portrait = width < height;
	const em = Math.min(width, height) * 0.03;
	const wide = 12.2 * em;
	context.save();
	context.font = `${em}px system-ui, sans-serif`;
	const lines = wrap(context, meaning, wide);
	const box = wide + 2 * em;
	const left = width * (portrait ? 0.94 : 0.975) - box;
	const top = height * (portrait ? 0.05 : 0.09);
	context.translate(left, top);
	context.fillStyle = "#14161aeb";
	context.strokeStyle = "#d9c08f80";
	context.lineWidth = em / 18;
	context.beginPath();
	context.roundRect(0, 0, box, (4 + 1.6 * lines.length) * em, em * 0.5);
	context.fill();
	context.stroke();
	context.textAlign = "left";
	context.textBaseline = "middle";
	context.fillStyle = "#f4f0e9";
	for (const [i, line] of lines.entries())
		context.fillText(line, em, (4 + i * 1.6) * em);
	context.fillStyle = "#d9c08f55";
	context.fillRect(em, 2.8 * em, wide, em / 18);
	context.fillStyle = "#e6cb98";
	context.font = `bold ${em * 1.1}px system-ui, sans-serif`;
	context.fillText(term, em, 1.55 * em, wide);
	context.restore();
}

/** Writes what is said into a frame of a movie. A portrait frame has it higher: its lowest part is for buttons. */
export function caption(context: CanvasRenderingContext2D, nameOf: NameOf) {
	const write = writing(nameOf);
	let over: CanvasRenderingContext2D | undefined;
	return (words: Words | undefined, burn = true) => {
		if (!words) return;
		if (burn || words.credit) {
			const { width, height } = context.canvas;
			const grown = grownIn(width, height, LOWEST_OF * Math.min(width, height));
			if (grown === 1) write(context, words, 1);
			else {
				over ??= document.createElement("canvas").getContext("2d")!;
				const wide = Math.round(Math.min(width, (height * 16) / 9) * grown);
				const high = Math.round((wide * 9) / 16);
				over.canvas.width = wide;
				over.canvas.height = high;
				write(over, words, grown);
				const bottom = width < height ? height * 0.87 + high * UNDER : height;
				context.drawImage(over.canvas, (width - wide) / 2, bottom - high);
			}
		}
		if (words.gloss) drawGloss(context, words.gloss);
	};
}
