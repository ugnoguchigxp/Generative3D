import type { Person } from "./asked";

/** Expression presets for the person editor and the Studio viewer. */
export const moods: { label: string; mood: Person["mood"] }[] = [
	{ label: "ふつう", mood: {} },
	{ label: "ほほえむ", mood: { smile: 0.75 } },
	{ label: "笑う", mood: { laugh: 0.9, squint: 0.3 } },
	{ label: "にやり", mood: { smile: 0.6, squint: 0.7, browsDown: 0.3 } },
	{ label: "驚く", mood: { browsUp: 1, pout: 0.3 } },
	{ label: "怒る", mood: { browsDown: 1, squint: 0.4 } },
	{ label: "困る", mood: { browsUp: 0.5, pout: 0.5, squint: 0.3 } },
	{ label: "むくれる", mood: { pout: 0.9, browsDown: 0.4 } },
	{ label: "目を閉じる", mood: { blinkLeft: 1, blinkRight: 1, smile: 0.4 } },
	{ label: "片目を閉じる", mood: { blinkLeft: 1, smile: 0.8 } },
];
