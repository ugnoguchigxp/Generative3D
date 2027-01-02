/** The same film, which also tells by `inspect` how many milliseconds it takes: `ready` to set it up, `frame` for one picture. */
import type { Film } from "./types";

/** One picture is drawn this many times, each time until the graphics card has done all of it. */
const TIMES = 10;

export function timed(film: Film): Film {
	return {
		...film,
		async create(context) {
			const begun = performance.now();
			const shot = await film.create(context);
			const ready = Math.round(performance.now() - begun);
			const gl = context.renderer.getContext();
			const pixel = new Uint8Array(4);
			let frame = 0;
			return {
				...shot,
				async draw(at) {
					await shot.draw(at);
					const from = performance.now();
					for (let k = 0; k < TIMES; k++) {
						await shot.draw(at);
						gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
					}
					frame = Number(((performance.now() - from) / TIMES).toFixed(1));
				},
				inspect: () => ({ ...shot.inspect?.(), ready, frame }),
			};
		},
	};
}
