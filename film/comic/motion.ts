import { Vector4, type Camera, type Vector3 } from "three";
import type { Page, Point } from "../../src/algorithms/comic";
import { counted } from "../../src/algorithms/limits";

export const standard = { wide: 1.6, high: 0.9 };

/** Use the final camera for this frame, after its matrices have been updated. */
export function projected(
	camera: Camera,
	point: Vector3,
	page: Page = standard,
): Point | null {
	const { x, y, z, w } = new Vector4(point.x, point.y, point.z, 1)
		.applyMatrix4(camera.matrixWorldInverse)
		.applyMatrix4(camera.projectionMatrix);
	if (
		![x, y, z, w].every(Number.isFinite) ||
		w <= 0 ||
		Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > w
	)
		return null;
	return [(page.wide * 0.5 * x) / w, (page.high * 0.5 * y) / w];
}

type Sample = {
	at: Vector3;
	cut: string | number;
	hidden?: boolean;
	jump?: boolean;
	/** First stopped frame, repeated until the next start. */
	stopped?: number;
	restart?: boolean;
};
export type MotionTrail = { points: readonly Point[]; opacity: number };
export function motionTrail(
	camera: Camera,
	frame: number,
	read: (frame: number) => Sample | null | undefined,
	{
		samples = 8,
		linger = 0,
		page = standard,
	}: { samples?: number; linger?: number; page?: Page } = {},
): MotionTrail | null {
	counted("frame", frame, 0, Number.MAX_SAFE_INTEGER);
	counted("samples", samples, 2, 16);
	counted("linger", linger, 0, 8);
	const current = read(frame);
	if (!current || current.hidden || current.jump) return null;
	const at = projected(camera, current.at, page);
	if (!at) return null;
	const history = new Map([[frame, current]]);
	function earlier(f: number) {
		if (f < 0) return;
		if (history.has(f)) return history.get(f);
		const sample = read(f);
		if (!sample || sample.hidden || sample.cut !== current!.cut) return;
		history.set(f, sample);
		return sample;
	}
	function stationary(a: Sample, b: Sample) {
		return a.stopped !== undefined || a.at.distanceToSquared(b.at) <= 1e-12;
	}
	let stop = current.stopped;
	if (stop !== undefined) counted("stopped", stop, 0, frame);
	let start = frame;
	let last = current;
	if (!current.restart && stop === undefined) {
		for (let f = frame; f >= Math.max(1, frame - linger); f--) {
			const prev = earlier(f - 1);
			if (!prev || last.jump || last.restart || !stationary(last, prev)) break;
			stop = f;
			last = prev;
		}
	}
	const points: Point[] = [at];
	let opacity = 1;
	if (stop !== undefined) {
		const age = frame - stop;
		if (age >= linger) return null;
		let next = current;
		for (let f = frame - 1; f >= stop - 1; f--) {
			const sample = earlier(f);
			if (
				!sample ||
				next.jump ||
				next.restart ||
				!projected(camera, sample.at, page)
			)
				return null;
			next = sample;
		}
		start = stop - 1;
		last = next;
		points.push(projected(camera, last.at, page)!);
		opacity = 1 - age / linger;
	} else last = current;
	for (let f = start - 1; f >= Math.max(0, start - samples + 1); f--) {
		const prev = earlier(f);
		// The position on the restart frame itself can start the next streak.
		if (!prev || last.jump || last.restart || stationary(last, prev)) break;
		const p = projected(camera, prev.at, page);
		if (!p) break;
		points.push(p);
		last = prev;
	}
	const distinct = points.filter(
		(p, i) => !i || p[0] !== points[i - 1]![0] || p[1] !== points[i - 1]![1],
	);
	if (distinct.length < 2) return null;
	// Stop position may add one more point to the requested history.
	return { points: distinct.slice(0, 16).reverse(), opacity };
}
