/** Google Japanese Chirp 3 HD. Measurements from the Japanese demos, not attributes of real people.
 * https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types
 * hz: median voiced pitch. span: 10th–90th percentile in semitones. brightness: difference energy in dB.
 */
const prefix = "ja-JP-Chirp3-HD-";
const profile = (
	name: string,
	sex: -1 | 1,
	hz: number,
	span: number,
	brightness: number,
) => ({
	voice: prefix + name,
	sex,
	hz,
	span,
	brightness,
});
export const profiles = [
	profile("Kore", -1, 219, 11.7, -14.8),
	profile("Charon", 1, 133, 12.4, -18.3),
	profile("Aoede", -1, 224, 11.5, -16.5),
	profile("Orus", 1, 161, 12.1, -17.5),
	profile("Leda", -1, 254, 11.6, -16),
	profile("Puck", 1, 158, 10.4, -15.4),
	profile("Gacrux", -1, 194, 12.2, -18.4),
	profile("Fenrir", 1, 151, 12, -17.9),
	profile("Achernar", -1, 281, 10.5, -16.4),
	profile("Achird", 1, 172, 9.8, -15),
	profile("Algenib", 1, 138, 12.2, -18.7),
	profile("Algieba", 1, 138, 11.8, -19.1),
	profile("Alnilam", 1, 152, 13.3, -18.4),
	profile("Autonoe", -1, 241, 13.4, -16.9),
	profile("Callirrhoe", -1, 249, 12.4, -15.9),
	profile("Despina", -1, 280, 13.2, -17.5),
	profile("Enceladus", 1, 129, 10.6, -19),
	profile("Erinome", -1, 249, 11.6, -15.8),
	profile("Iapetus", 1, 137, 11.7, -18.7),
	profile("Laomedeia", -1, 258, 14, -17.1),
	profile("Pulcherrima", -1, 167, 13.8, -16.7),
	profile("Rasalgethi", 1, 175, 12.3, -17.8),
	profile("Sadachbia", 1, 152, 10.3, -17.2),
	profile("Sadaltager", 1, 147, 11.7, -17.5),
	profile("Schedar", 1, 134, 12.8, -12.6),
	profile("Sulafat", -1, 251, 10.3, -15.1),
	profile("Umbriel", 1, 153, 13.6, -18.3),
	profile("Vindemiatrix", -1, 209, 14.5, -18.5),
	profile("Zephyr", -1, 246, 11.1, -17.4),
	profile("Zubenelgenubi", 1, 181, 10.1, -17.8),
];
export type ChatVoice = (typeof profiles)[number];
const byName = new Map(profiles.map((it) => [it.voice, it]));
export const profileOf = (voice: string) => byName.get(voice);
export const defaultChatVoices = profiles.map(({ voice }) => voice);
export const defaultChatVoice = defaultChatVoices[0]!;

export function chatVoiceLabel(voice: string) {
	const name = voice.slice(prefix.length);
	const info = profileOf(voice);
	if (!info) return name;
	const { sex, hz } = info;
	const pitch =
		hz < (sex > 0 ? 145 : 220)
			? "低め"
			: hz > (sex > 0 ? 160 : 252)
				? "高め"
				: "中音";
	return `${name}（${sex > 0 ? "男性" : "女性"}・${pitch}）`;
}
