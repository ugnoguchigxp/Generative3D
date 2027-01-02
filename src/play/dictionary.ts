/** Spellings for speech only. A work can give any of these words its own reading. */
export const commonReadings = {
	館: "やかた",
	録って: "とって",
	日時計: "ひどけい",
	夏至: "げし",
} as const;

/** Don't take 館 out of 自然館 or 館長, or a name out of a longer name in katakana or Latin letters. */
const parts =
	/[\p{Script=Han}々]+|[\p{Script=Katakana}ー]+|[\p{Script=Latin}\p{N}]+|./gsu;

/** Longest literal match at each boundary. Never look up the replacement itself. */
export function withDictionary(
	text: string,
	dictionary?: Readonly<Record<string, string>>,
) {
	const entries = Object.entries({ ...commonReadings, ...dictionary }).sort(
		([a], [b]) => b.length - a.length,
	);
	const starts = new Set(
		Array.from(text.matchAll(parts), (part) => part.index),
	);
	let result = "";
	let from = 0;
	for (const start of starts) {
		if (start < from) continue;
		const hit = entries.find(
			([word]) =>
				text.startsWith(word, start) &&
				(start + word.length === text.length ||
					starts.has(start + word.length)),
		);
		if (!hit) continue;
		result += text.slice(from, start) + hit[1];
		from = start + hit[0].length;
	}
	return result + text.slice(from);
}
