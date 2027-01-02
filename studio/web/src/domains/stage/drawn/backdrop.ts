import { backdrop, initial, type Settings } from "@shared/stage/backdrops";
import type { Backdrop } from "@shared/stage/gallery";

export function openBackdrop(
	host: HTMLElement,
	id: Backdrop["id"],
	failed: () => void,
) {
	let layer: ReturnType<Awaited<ReturnType<typeof backdrop>>> | undefined;
	let settings = initial;
	let closed = false;
	let paused = false;
	let frame = 0;
	let seconds = 0;
	let previous: number | undefined;
	const resize = new ResizeObserver(() => {
		layer?.scene.resize();
		wake();
	});
	function close() {
		closed = true;
		resize.disconnect();
		cancelAnimationFrame(frame);
		layer?.scene.dispose();
		layer = undefined;
	}
	function fail() {
		if (closed) return;
		close();
		failed();
	}
	function draw(time: number) {
		frame = 0;
		if (!layer) return;
		if (layer.scene.lost) return fail();
		if (!paused && previous !== undefined)
			seconds += Math.min(time - previous, 250) / 1000;
		previous = time;
		try {
			layer.scene.render(seconds, paused);
		} catch {
			return fail();
		}
		if (!paused) wake();
	}
	// Async scenery can become ready even while the preview is paused.
	function wake() {
		if (!closed && !frame) frame = requestAnimationFrame(draw);
	}
	void backdrop(id)
		.then((create) => {
			if (closed) return;
			layer = create(host, wake);
			layer.adjust(settings);
			resize.observe(host);
			wake();
		})
		.catch(fail);
	return {
		adjust(next: Settings) {
			settings = next;
			layer?.adjust(next);
			wake();
		},
		pause(value: boolean) {
			paused = value;
			previous = undefined;
			wake();
		},
		close,
	};
}
