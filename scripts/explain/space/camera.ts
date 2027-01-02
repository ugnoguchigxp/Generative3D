import * as T from "three";
import type { CameraOffset } from "../../../src/explain/core/scenario";
import { button, el, pressed } from "../controls";

const home: CameraOffset = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 };
const clamp = T.MathUtils.clamp;
const minZoom = 0.6,
	maxZoom = 5;
type Position = { clientX: number; clientY: number };
function fingers(list: TouchList) {
	const a = list[0]!,
		b = list[1] ?? a;
	return {
		x: (a.clientX + b.clientX) / 2,
		y: (a.clientY + b.clientY) / 2,
		span: Math.max(1, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)),
	};
}

/** A gesture changes offsets from the lesson's preset. No camera or event loop per pane. */
export function cameraControls(
	canvas: HTMLCanvasElement,
	change: (next?: CameraOffset) => void,
) {
	const controller = new AbortController();
	const { signal } = controller;
	const zoomIn = button("zoomIn"),
		zoomOut = button("zoomOut"),
		reset = button("resetView"),
		touch = button("touchLook"),
		scale = el("magnification");
	const spherical = new T.Spherical(),
		direction = new T.Vector3();
	let current = home,
		width = 1,
		height = 1,
		minPitch = 0,
		maxPitch = 0;
	function frame(
		camera: T.PerspectiveCamera,
		target: T.Vector3,
		mode: "orbit" | "eye" | "free",
		w: number,
		h: number,
		offset = home,
		preview = false,
	) {
		const saved = [minPitch, maxPitch] as const;
		if (!preview) {
			width = w;
			height = h;
			current = offset;
		}
		// Inside a room or on a platform, turn the line of sight without moving through walls.
		const inside = mode === "eye";
		direction.subVectors(camera.position, target);
		if (inside) direction.negate();
		spherical.setFromVector3(direction);
		minPitch =
			spherical.phi - (mode === "orbit" ? Math.PI / 2 : Math.PI - 0.0001);
		maxPitch = spherical.phi - 0.0001;
		if (offset.yaw || offset.pitch) {
			spherical.theta += offset.yaw;
			spherical.phi -= clamp(offset.pitch, Math.min(0, minPitch), maxPitch);
			direction.setFromSpherical(spherical);
			if (inside) target.copy(camera.position).add(direction);
			else camera.position.copy(target).add(direction);
		}
		camera.lookAt(target);
		camera.zoom = offset.zoom;
		camera.setViewOffset(w, h, -offset.x * w, -offset.y * h, w, h);
		if (preview) {
			[minPitch, maxPitch] = saved;
			return;
		}
		const value = Math.round(offset.zoom * 100) + "%";
		if (scale.textContent !== value) scale.textContent = value;
		zoomIn.disabled = offset.zoom >= maxZoom;
		zoomOut.disabled = offset.zoom <= minZoom;
		reset.disabled = offset === home;
	}
	function move(dx: number, dy: number, pan: boolean, factor = 1) {
		const v = current;
		const zoom = clamp(v.zoom * factor, minZoom, maxZoom),
			ratio = zoom / v.zoom;
		const turn = 3.2 / (Math.min(width, height) * v.zoom);
		const yaw = pan ? v.yaw : (v.yaw - dx * turn) % (2 * Math.PI);
		const pitch = pan
			? v.pitch
			: clamp(v.pitch + dy * turn, Math.min(0, minPitch), maxPitch);
		const limit = zoom * 0.51;
		const x = clamp(v.x * ratio + (pan ? dx / width : 0), -limit, limit);
		const y = clamp(v.y * ratio + (pan ? dy / height : 0), -limit, limit);
		if (
			yaw !== v.yaw ||
			pitch !== v.pitch ||
			x !== v.x ||
			y !== v.y ||
			zoom !== v.zoom
		)
			change({ yaw, pitch, x, y, zoom });
	}
	function zoom(factor: number) {
		move(0, 0, true, factor);
	}
	function restore() {
		if (current !== home) change();
	}
	zoomIn.addEventListener("click", () => zoom(1.25), { signal });
	zoomOut.addEventListener("click", () => zoom(0.8), { signal });
	reset.addEventListener("click", restore, { signal });
	canvas.addEventListener("dblclick", restore, { signal });
	canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
	let drag: (Position & { pointerId: number; pan: boolean }) | undefined;
	canvas.addEventListener(
		"pointerdown",
		(e) => {
			if (e.pointerType === "touch" || drag || e.button > 2) return;
			e.preventDefault();
			canvas.focus({ preventScroll: true });
			canvas.setPointerCapture(e.pointerId);
			drag = {
				clientX: e.clientX,
				clientY: e.clientY,
				pointerId: e.pointerId,
				pan: e.shiftKey || e.button !== 0,
			};
			canvas.classList.add("dragging");
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(e) => {
			if (!drag || e.pointerId !== drag.pointerId) return;
			const dx = e.clientX - drag.clientX,
				dy = e.clientY - drag.clientY;
			drag.clientX = e.clientX;
			drag.clientY = e.clientY;
			move(dx, dy, drag.pan || e.shiftKey);
		},
		{ signal },
	);
	function end(e: PointerEvent) {
		if (drag?.pointerId !== e.pointerId) return;
		drag = undefined;
		canvas.classList.remove("dragging");
	}
	for (const type of [
		"pointerup",
		"pointercancel",
		"lostpointercapture",
	] as const)
		canvas.addEventListener(type, end, { signal });
	canvas.addEventListener(
		"wheel",
		(e) => {
			if (document.activeElement !== canvas && !e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			const delta =
				e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1);
			zoom(Math.exp(-clamp(delta, -250, 250) * (e.ctrlKey ? 0.008 : 0.0016)));
		},
		{ passive: false, signal },
	);
	canvas.addEventListener(
		"keydown",
		(e) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			switch (e.key) {
				case "ArrowLeft":
					move(-20, 0, e.shiftKey);
					break;
				case "ArrowRight":
					move(20, 0, e.shiftKey);
					break;
				case "ArrowUp":
					move(0, -20, e.shiftKey);
					break;
				case "ArrowDown":
					move(0, 20, e.shiftKey);
					break;
				case "+":
				case "=":
					zoom(1.25);
					break;
				case "-":
					zoom(0.8);
					break;
				case "Home":
				case "0":
					restore();
					break;
				case "Escape":
					canvas.blur();
					break;
				default:
					return;
			}
			e.preventDefault();
		},
		{ signal },
	);

	// Let an ordinary vertical swipe scroll the chat. A two-finger gesture always controls the camera.
	let locked = false,
		rotating = false,
		last: ReturnType<typeof fingers> | undefined;
	function lock(on: boolean) {
		locked = on;
		canvas.style.touchAction = on ? "none" : "auto";
		pressed(touch, on);
		el("touchLabel").textContent = on ? "操作を終了" : "カメラ操作";
	}
	touch.addEventListener("click", () => lock(!locked), { signal });
	function start(e: TouchEvent) {
		rotating = locked;
		last = e.touches.length ? fingers(e.touches) : undefined;
		if (e.touches.length > 1 && e.cancelable) e.preventDefault();
	}
	for (const type of ["touchstart", "touchend", "touchcancel"] as const)
		canvas.addEventListener(type, start, { signal, passive: false });
	canvas.addEventListener(
		"touchmove",
		(e) => {
			if (!last || !e.touches.length || !e.cancelable) return;
			const next = fingers(e.touches),
				dx = next.x - last.x,
				dy = next.y - last.y;
			const pair = e.touches.length > 1;
			if (!pair && !rotating && Math.abs(dy) > Math.abs(dx)) {
				last = undefined;
				return;
			}
			e.preventDefault();
			rotating = true;
			move(dx, dy, pair, pair ? next.span / last.span : 1);
			last = next;
		},
		{ signal, passive: false },
	);
	function dispose() {
		controller.abort();
		lock(false);
		canvas.classList.remove("dragging");
		if (drag && canvas.hasPointerCapture(drag.pointerId))
			canvas.releasePointerCapture(drag.pointerId);
	}
	return { frame, dispose };
}
