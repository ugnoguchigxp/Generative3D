/** Offline export. Importing a screening copy never starts a render or creates an encoder. */
import {
	AudioBufferSource,
	BufferTarget,
	CanvasSource,
	Mp4OutputFormat,
	Output,
	canEncodeAudio,
	canEncodeVideo,
} from "mediabunny";
import { recordSrt } from "./srt";

export type Movie = {
	canvas: HTMLCanvasElement;
	fps: number;
	duration: number;
	draw(frame: number): string | void | Promise<string | void>;
	sound?: () => Promise<AudioBuffer>;
	/** What it was drawn with goes back to the player. */
	restore?(): void;
};

async function encode(
	movie: Movie,
	burn: boolean,
	signal: AbortSignal,
	progress: (text: string) => void,
) {
	const { canvas, fps, duration } = movie;
	const bitrate = 5_000_000;
	if (
		!(await canEncodeVideo("avc", {
			width: canvas.width,
			height: canvas.height,
			bitrate,
		})) ||
		(movie.sound &&
			!(await canEncodeAudio("aac", {
				sampleRate: 48000,
				numberOfChannels: 2,
			})))
	)
		throw new Error(
			"このブラウザーでは MP4 を作れません。Chrome で開いてください。",
		);
	const target = new BufferTarget();
	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: false }),
		target,
	});
	const video = new CanvasSource(canvas, {
		codec: "avc",
		bitrate,
		keyFrameInterval: 2,
	});
	output.addVideoTrack(video, { frameRate: fps });
	const audio =
		movie.sound && new AudioBufferSource({ codec: "aac", bitrate: 192_000 });
	if (audio) output.addAudioTrack(audio);
	signal.throwIfAborted();
	await output.start();
	try {
		const samples = await movie.sound?.();
		const frames = Math.ceil(duration * fps);
		const subtitles = burn ? undefined : recordSrt(fps);
		for (let frame = 0; frame < frames; frame++) {
			signal.throwIfAborted();
			const time = frame / fps;
			if (frame % fps === 0 && samples && audio) {
				// Feed one second at a time, so encoders need not queue an entire episode.
				const rate = samples.sampleRate;
				const offset = Math.round(time * rate);
				const length = Math.min(rate, Math.round(duration * rate) - offset);
				if (length > 0) {
					const chunk = new AudioBuffer({
						length,
						sampleRate: rate,
						numberOfChannels: samples.numberOfChannels,
					});
					for (let i = 0; i < samples.numberOfChannels; i++)
						chunk
							.getChannelData(i)
							.set(samples.getChannelData(i).subarray(offset, offset + length));
					await audio.add(chunk);
				}
			}
			const speech = await movie.draw(frame);
			subtitles?.see(frame, speech ?? "");
			await video.add(time, 1 / fps);
			if (frame % 6 === 0)
				progress(
					"動画出力中　" + Math.floor(((frame + 1) * 100) / frames) + "%",
				);
		}
		signal.throwIfAborted();
		progress("MP4 を仕上げています…");
		await output.finalize();
		return {
			mp4: new Blob([target.buffer!], { type: "video/mp4" }),
			srt: subtitles?.finish(frames),
		};
	} finally {
		if (output.state === "started") await output.cancel();
	}
}

export function videoButton(
	parent: HTMLElement,
	selectable: boolean,
	prepare: (burn: boolean) => Movie | Promise<Movie>,
) {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = "動画出力";
	button.style.whiteSpace = "nowrap";
	parent.append(button);
	button.onclick = async () => {
		if (button.disabled) return;
		button.disabled = true;
		const stop = new AbortController();
		const panel = document.createElement("dialog");
		panel.setAttribute("aria-label", "動画出力");
		panel.style.cssText =
			"background:#172e37;color:#fff4dc;border:1px solid #668285;border-radius:12px;padding:24px;max-width:min(92vw,32em);text-align:center;font:16px/1.7 system-ui";
		const status = document.createElement("p");
		status.role = "status";
		const progress = (text: string) => {
			status.textContent = text;
		};
		const cancel = document.createElement("button");
		cancel.textContent = "中止";
		cancel.style.cssText =
			"color:#fff4dc;background:#27434c;border:1px solid #789598;padding:7px 15px;border-radius:6px;width:auto";
		panel.append(status, cancel);
		(document.fullscreenElement ?? document.body).append(panel);
		panel.onkeydown = (e) => e.stopPropagation();
		panel.oncancel = (e) => {
			e.preventDefault();
			cancel.click();
		};
		const urls: string[] = [];
		const close = () => {
			panel.close();
			panel.remove();
			button.disabled = false;
			for (const url of urls) setTimeout(() => URL.revokeObjectURL(url), 60000);
		};
		const save = (name: string, filename: string, blob: Blob) => {
			const url = URL.createObjectURL(blob);
			urls.push(url);
			const link = document.createElement("a");
			link.href = url;
			link.download = filename;
			link.textContent = name;
			link.style.cssText =
				"display:inline-block;color:#142d35;background:#f0ce94;margin-right:16px;padding:7px 15px;border-radius:6px;text-decoration:none";
			panel.insertBefore(link, cancel);
			return link;
		};
		async function exportMovie(burn: boolean) {
			let movie: Movie | undefined;
			cancel.onclick = () => stop.abort();
			progress("動画出力の準備中…");
			try {
				movie = await prepare(burn);
				const { mp4, srt } = await encode(movie, burn, stop.signal, progress);
				stop.signal.throwIfAborted();
				const title = document.title.replace(/[\\/:*?"<>|]/g, "_");
				const stem = burn ? title : `${title}_台詞字幕なし`;
				const link = save("MP4 を保存", stem + ".mp4", mp4);
				if (srt)
					save(
						"日本語 SRT を保存",
						stem + ".ja.srt",
						new Blob([srt], { type: "text/plain;charset=utf-8" }),
					);
				progress("動画ができました。");
				link.focus();
			} catch (e) {
				if (stop.signal.aborted) close();
				else {
					console.error(e);
					progress(
						e instanceof Error ? e.message : "動画を出力できませんでした。",
					);
				}
			} finally {
				cancel.textContent = "閉じる";
				cancel.onclick = close;
				movie?.restore?.();
			}
		}
		if (selectable) {
			const options = document.createElement("div");
			const burn = document.createElement("input");
			burn.type = "checkbox";
			burn.checked = true;
			const label = document.createElement("label");
			label.append(burn, "台詞字幕を焼き込む");
			const hint = document.createElement("p");
			hint.textContent =
				"焼き込みを外すと、YouTube 用の日本語 SRT も保存できます。";
			const start = document.createElement("button");
			start.type = "button";
			start.textContent = "書き出す";
			start.onclick = () => {
				options.remove();
				void exportMovie(burn.checked);
				cancel.focus();
			};
			options.append(label, hint, start);
			panel.insertBefore(options, cancel);
			cancel.onclick = close;
		}
		panel.showModal();
		if (!selectable) void exportMovie(true);
	};
}
