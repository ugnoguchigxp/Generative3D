function timestamp(frame: number, fps: number) {
	const ms = Math.round((frame * 1000) / fps);
	const fields = [
		Math.floor(ms / 3_600_000),
		Math.floor(ms / 60_000) % 60,
		Math.floor(ms / 1000) % 60,
	];
	return (
		fields.map((field) => String(field).padStart(2, "0")).join(":") +
		"," +
		String(ms % 1000).padStart(3, "0")
	);
}

/** Records changes in the caption presented from each frame, including changes to silence. */
export function recordSrt(fps: number) {
	const entries: string[] = [];
	let from = 0;
	let current = "";
	function see(frame: number, text: string) {
		if (text === current) return;
		if (current && frame > from)
			entries.push(
				`${entries.length + 1}\r\n${timestamp(from, fps)} --> ${timestamp(frame, fps)}\r\n${current.replaceAll("\n", "\r\n")}\r\n`,
			);
		from = frame;
		current = text;
	}
	return {
		see,
		finish(frames: number) {
			see(frames, "");
			return entries.join("\r\n");
		},
	};
}
