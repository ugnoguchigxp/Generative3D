const LETTER = 47;
const WIDEST = 1692;
const BOTTOM = 26;
/** Caption measurements on a 1920 by 1080 picture. */
export const captionSize = { letter: LETTER, bottom: BOTTOM };
const FACE = `600 ${LETTER}px "Hiragino Sans","Yu Gothic",sans-serif`;
/** Keep a short caption on one line. */
const ONE = 32 * LETTER;

const words = new Intl.Segmenter("ja", { granularity: "word" });
const letters = new Intl.Segmenter("ja", { granularity: "grapheme" });
const cut = (how: Intl.Segmenter, text: string) =>
	Array.from(how.segment(text), ({ segment }) => segment);
/** How much a row's end between those two is in the way: least after a sentence, most within a word. */
function between(before: string, after: string) {
	if (/[「『（(【〈《]$/u.test(before)) return 1e6;
	if (
		/^[、。，．・：；？！?!…ー」』）)】〉》（(ぁぃぅぇぉっゃゅょァィゥェォッャュョ々]/u.test(
			after,
		)
	)
		return 1e6;
	if (/[。！？!?…」』]$/u.test(before)) return 0;
	if (/[、\s]$/u.test(before)) return 10;
	// (A particle or the end of a verb is left with what it belongs to.)
	if (/^\p{Script=Hiragana}/u.test(after)) return 400;
	return /\p{Script=Hiragana}$/u.test(before) ? 160 : 300;
}

/** What one row more is worth, if its end or another's is so less in the way. */
const MORE = 150;

/** The rows of what is said, about as long as one another, and each no wider than `most`. */
export function rowsOf(
	text: string,
	wideOf: (text: string) => number,
	most = WIDEST,
): string[] {
	return text.split(/\r?\n/).flatMap((line) => {
		const whole = wideOf(line);
		if (whole <= (most * ONE) / WIDEST) return line.trim() || [];
		const parts = cut(words, line).flatMap((part) =>
			wideOf(part) > most ? cut(letters, part) : part,
		);
		/** Where each of them ends, as wide as they are one by one. */
		const ends = [0];
		for (const part of parts) ends.push(ends.at(-1)! + wideOf(part));
		type Way = { cost: number; at: number[] };
		/** In so many rows, if they are wide enough for it. */
		const inRows = (many: number) => {
			const mean = whole / many / LETTER;
			let ways = new Map<number, Way>([[0, { cost: 0, at: [] }]]);
			for (let row = 1; row <= many; row++) {
				const next = new Map<number, Way>();
				for (const [from, { cost, at }] of ways)
					for (let to = from + 1; to <= parts.length; to++) {
						const wide = ends[to]! - ends[from]!;
						if (wide > most) break;
						const last = to === parts.length;
						if (last !== (row === many)) continue;
						const all =
							cost +
							(wide / LETTER - mean) ** 2 +
							(last ? 0 : between(parts[to - 1]!, parts[to]!));
						if (all < (next.get(to)?.cost ?? Infinity))
							next.set(to, { cost: all, at: [...at, to] });
					}
				ways = next;
			}
			return ways.get(parts.length);
		};
		let many = Math.max(2, Math.ceil(whole / most));
		let way = inRows(many);
		while (!way && many < parts.length) way = inRows(++many);
		const more = inRows(many + 1);
		if (more && more.cost + MORE < (way?.cost ?? Infinity)) way = more;
		if (way)
			return way.at.map((to, i) =>
				parts
					.slice(way.at[i - 1] ?? 0, to)
					.join("")
					.trim(),
			);
		return line;
	});
}

type Layout = {
	text: string;
	width: number;
	lines: string[];
};
const layouts = new WeakMap<CanvasRenderingContext2D, Layout>();

/** Draw a subtitle or an on-screen note. Strings wrap to fit, while arrays supply the line breaks.
 * `widthRatio` is the visible fraction of a larger canvas. `reveal` shows only that many
 * characters of a string, keeping the position of the full line as the words appear.
 * `centerY` centers the subtitle at that height on a 1920×1080 picture.
 */
export function drawCaption(
	c: CanvasRenderingContext2D,
	words: string | readonly string[],
	{
		speaker,
		accent = "#ffda8b",
		widthRatio = 1,
		reveal,
		centerY,
	}: {
		speaker?: string;
		accent?: string;
		widthRatio?: number;
		reveal?: number;
		centerY?: number;
	} = {},
) {
	const { width, height } = c.canvas;
	const scale = Math.min(width / 1920, height / 1080);
	if (!scale) return;
	const wide = WIDEST * widthRatio;
	c.save();
	c.setTransform(scale, 0, 0, scale, width / 2, height - 1080 * scale);
	c.textBaseline = "middle";
	c.shadowColor = "transparent";
	c.shadowOffsetX = c.shadowOffsetY = 0;
	c.font = FACE;
	let lines: readonly string[];
	if (typeof words === "string") {
		let layout = layouts.get(c);
		if (layout?.text !== words || layout.width !== wide) {
			layout = {
				text: words,
				width: wide,
				lines: rowsOf(words, (s) => c.measureText(s).width, wide),
			};
			layouts.set(c, layout);
		}
		lines = layout.lines;
	} else lines = words.map((line) => line.trim()).filter(Boolean);
	if (!lines.length) {
		c.restore();
		return;
	}
	const step = 66;
	const span = (lines.length - 1) * step;
	const first =
		centerY === undefined ? 1080 - BOTTOM - 36 - span : centerY - span / 2;
	// Fill the combined path once so overlapping backgrounds have the same opacity.
	const back = new Path2D();
	const visible: { text: string; x: number; y: number; width: number }[] = [];
	let offset = 0;
	for (const [i, line] of lines.entries()) {
		const y = first + i * step;
		const measured = c.measureText(line).width;
		const width = Math.min(wide, measured);
		let text = line;
		if (typeof words === "string" && reveal !== undefined) {
			const start = words.indexOf(line, offset);
			offset = start + line.length;
			text = line.slice(0, Math.max(0, reveal - start));
		}
		if (!text) continue;
		const shownWidth =
			text === line
				? width
				: c.measureText(text).width * Math.min(1, wide / measured);
		back.roundRect(-width / 2 - 22, y - 36, shownWidth + 44, 72, 12);
		visible.push({ text, x: -width / 2, y, width: shownWidth });
	}
	c.fillStyle = "#06131bc4";
	c.fill(back);
	c.shadowBlur = 6 * scale;
	c.shadowColor = "#0d1d27";
	c.fillStyle = "#fff9ed";
	c.textAlign = "left";
	for (const { text, x, y, width } of visible) c.fillText(text, x, y, width);

	const name = speaker?.trim();
	if (visible.length && name && name !== "語り") {
		const y = first - (lines.length === 1 ? 75 : 68);
		c.textAlign = "center";
		c.font = '600 35px "Hiragino Mincho ProN","Yu Mincho",serif';
		const w = Math.max(142, Math.min(wide, c.measureText(name).width) + 44);
		const tag = new Path2D();
		tag.roundRect(-w / 2, y - 26, w, 52, 6);
		c.shadowColor = "transparent";
		c.fillStyle = "#0e202dea";
		c.fill(tag);
		c.shadowColor = "#0d1d27";
		c.fillStyle = accent;
		c.fillText(name, 0, y, wide);
	}
	c.restore();
}

/** Text for a subtitle track, without the separate visual label used on the picture. */
export function subtitleText(
	words: string | readonly string[],
	speaker?: string,
) {
	const text = (typeof words === "string" ? words : words.join("\n"))
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean)
		.join("\n");
	const name = speaker?.trim();
	return text && name && name !== "語り" ? `${name}：${text}` : text;
}

/** Films and their host are bundled separately. The canvas carries the current subtitle mode. */
export function drawDialogue(
	c: CanvasRenderingContext2D,
	words: Parameters<typeof drawCaption>[1],
	options?: Parameters<typeof drawCaption>[2],
) {
	switch (c.canvas.dataset.dialogue) {
		case "off":
			return;
		case "record": {
			const reveal = options?.reveal;
			const text = subtitleText(
				typeof words === "string" && reveal !== undefined
					? words.slice(0, Math.max(0, reveal))
					: words,
				options?.speaker,
			);
			if (text)
				c.canvas.dataset.dialogueText = [c.canvas.dataset.dialogueText, text]
					.filter(Boolean)
					.join("\n");
			return;
		}
		default:
			drawCaption(c, words, options);
	}
}
