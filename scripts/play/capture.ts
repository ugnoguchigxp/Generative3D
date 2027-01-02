/** Renders a theater page at fixed times for the Studio's MP4 encoder. */
import type { Cue, Show, Track } from "../../src/player";
import { mixSound } from "../../src/player/sound";
import { caption, spokenText } from "./captions";
import type { NameOf } from "./japanese";

const RATE = 48_000;

export function captureOf(
	show: Show,
	picture: HTMLCanvasElement,
	track: Track | null,
	cues: readonly Cue[],
	nameOf: NameOf,
) {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d", {
		alpha: false,
		willReadFrequently: true,
	});
	if (!context) throw new Error("動画の画面を用意できませんでした。");
	const subtitle = caption(context, nameOf);
	let audio: AudioBuffer | undefined;

	const paint = (
		second: number,
		width: number,
		height: number,
		burn = true,
	) => {
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		const drawn = show.draw(second, { width, height });
		if (!drawn) throw new Error("場面を描けませんでした。");
		context.fillStyle = "#14161a";
		context.fillRect(0, 0, width, height);
		context.drawImage(picture, 0, Math.round((height - picture.height) / 2));
		subtitle(drawn.scene.words, burn);
		return drawn;
	};
	return {
		canvas,
		paint,
		seconds: show.clock.seconds(),
		hasSound: cues.length > 0,
		frame(second: number, width: number, height: number, burn: boolean) {
			const drawn = paint(second, width, height, burn);
			return {
				rgba: new Uint8Array(
					context.getImageData(0, 0, width, height).data.buffer,
				).toBase64(),
				speech: burn ? "" : spokenText(drawn.scene.words, nameOf),
			};
		},
		async soundBuffer(samples: number) {
			if (!track) throw new Error("上演の音を読めませんでした。");
			const mixed = await mixSound(
				new OfflineAudioContext(2, samples, RATE),
				track.clips,
				cues,
				show.clock.seconds(),
			);
			let peak = 1;
			for (const channel of [0, 1])
				for (const sample of mixed.getChannelData(channel))
					peak = Math.max(peak, Math.abs(sample));
			const gain = 1 / peak;
			if (gain !== 1)
				for (const channel of [0, 1]) {
					const values = mixed.getChannelData(channel);
					for (let i = 0; i < values.length; i++) values[i] = values[i]! * gain;
				}
			return mixed;
		},
		async mix(samples: number) {
			audio = await this.soundBuffer(samples);
		},
		pcm(start: number, count: number) {
			const out = new Float32Array(2 * count);
			for (const channel of [0, 1]) {
				const input = audio!.getChannelData(channel);
				for (let i = 0; i < count; i++)
					out[i * 2 + channel] = input[start + i]!;
			}
			if (start + count >= audio!.length) audio = undefined;
			return new Uint8Array(out.buffer).toBase64();
		},
	};
}
