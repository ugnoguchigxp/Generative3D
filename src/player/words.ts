/** What is said, to be read over the picture. How it looks is for the page to say. */
import type { Scene } from "../play";

export type Words = NonNullable<Scene["words"]>;
/** Prefer a break after punctuation to one between a term and its reading. */
export const phrases = (text: string) => text.split(/(?<=[、。])/u);

export type Subtitles = {
	/** To be laid over the picture. Two spans, of the classes `who` and `text`; hidden while nobody says anything. */
	element: HTMLElement;
	/** A separate note so it can sit outside the picture on small screens. */
	gloss: HTMLElement;
	show(words: Words | undefined): void;
};

/** `nameOf`: what the page calls somebody of the cast. */
export function createSubtitles(
	nameOf: (who: string) => string = (who) => who,
): Subtitles {
	const element = document.createElement("p");
	const [who, text] = ["who", "text"].map((name) => {
		const span = document.createElement("span");
		span.className = name;
		element.append(span);
		return span;
	});
	element.hidden = true;
	const gloss = document.createElement("aside");
	gloss.className = "gloss";
	gloss.setAttribute("aria-label", "言葉の解説");
	const term = document.createElement("strong");
	const meaning = document.createElement("span");
	gloss.append(term, meaning);
	gloss.hidden = true;
	let shown: string | undefined;
	return {
		element,
		gloss,
		show(words) {
			// The page is touched only when the words change, not with every picture.
			const now = words && JSON.stringify(words);
			if (now === shown) return;
			shown = now;
			element.hidden = !words;
			who!.textContent = words?.who === undefined ? "" : nameOf(words.who);
			who!.hidden = words?.who === undefined;
			if (words?.gloss) {
				text!.replaceChildren(
					...phrases(words.text).map((part) => {
						const phrase = document.createElement("span");
						phrase.textContent = part;
						return phrase;
					}),
				);
			} else text!.textContent = words?.text ?? "";
			gloss.hidden = !words?.gloss;
			term.textContent = words?.gloss?.term ?? "";
			meaning.textContent = words?.gloss?.meaning ?? "";
		},
	};
}
