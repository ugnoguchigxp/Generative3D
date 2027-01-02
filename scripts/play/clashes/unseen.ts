/**
 * A work performed where nothing can be drawn: the people and the things are made and moved as they are in a page, and all
 * that would paint does nothing. For a process of its own (./find.ts): it puts stand-ins for what a page has into its globals.
 */
import { Group, PerspectiveCamera, type WebGLRenderer } from "three";
import type { Judgement, Registered, Work } from "../../../src/play";
import type { Makers, Seen, StageDrawn } from "../../../src/player";
import { highAt } from "../../../src/stages/rooms/set/plan";

/** Takes everything, and is nothing. */
const nothing: unknown = new Proxy(() => {}, {
	get: (_, key) =>
		key === Symbol.toPrimitive
			? () => 0
			: key === Symbol.iterator
				? function* () {}
				: key === "then"
					? undefined
					: key === "length"
						? 0
						: nothing,
	apply: () => nothing,
	set: () => true,
});
/** What pictures are painted with: letters have a width, and what is read back is black. */
const brushOf = (canvas: Canvas) => {
	const dots = (w: number, h: number) => ({
		width: w,
		height: h,
		data: new Uint8ClampedArray(Math.max(4, Math.abs(w * h) * 4)),
	});
	const own: Record<PropertyKey, unknown> = {
		canvas,
		measureText: ({ length }: string) => ({
			width: length * 10,
			actualBoundingBoxAscent: 8,
			actualBoundingBoxDescent: 2,
			fontBoundingBoxAscent: 8,
			fontBoundingBoxDescent: 2,
		}),
		createImageData: (w: number, h: number) => dots(w, h),
		getImageData: (_: number, __: number, w: number, h: number) => dots(w, h),
		getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
	};
	return new Proxy(own, {
		get: (_, key) => (key in own ? own[key] : () => nothing),
		set(_, key, value) {
			own[key] = value;
			return true;
		},
	});
};
class Canvas {
	style = {};
	#brush: unknown;
	constructor(
		public width = 300,
		public height = 150,
	) {}
	getContext() {
		return (this.#brush ??= brushOf(this));
	}
	addEventListener() {}
	removeEventListener() {}
	transferToImageBitmap() {
		return this;
	}
	toDataURL() {
		return "data:,";
	}
}
/** Has a process make what else only a page makes. Once, and before anything that paints is read in. */
export function withoutPage() {
	const createElement = () => new Canvas();
	Object.assign(globalThis, {
		OffscreenCanvas: Canvas,
		createImageBitmap: async () => new Canvas(4, 4),
		document: {
			createElement,
			createElementNS: createElement,
			addEventListener() {},
			fonts: { load: async () => [], add() {}, ready: Promise.resolve() },
		},
		FontFace: class {
			async load() {
				return this;
			}
		},
		Path2D: class {
			constructor() {
				return nothing as object;
			}
		},
		ProgressEvent: class extends Event {},
		self: globalThis,
	});
}

type On = Pick<StageDrawn, "groundAt" | "waterAt">;
/** A stage of which nothing is there but its ground, and whoever comes onto it. It says from where it would be drawn. */
const bare = (own: On, from: (seen: Seen) => void): StageDrawn => {
	const actors = new Group();
	return {
		...own,
		actors,
		air: new Group(),
		prepare: async () => {},
		resize() {},
		draw(seen) {
			from(seen);
			actors.updateMatrixWorld(true);
		},
		dispose() {},
	};
};

/** Everything that a work needs, performed: `at` draws nothing, and has all be where they are then. */
export async function performed(
	judged: Judgement & { work: Work },
	registered: Registered,
	groundOf: (stage: string) => On | undefined,
) {
	const [{ createMakers }, { people }, { createShow }] = await Promise.all([
		import("../makers"),
		import("../../../film/people"),
		import("../../../src/player"),
	]);
	const stages = new Map<string, StageDrawn>();
	const camera = new PerspectiveCamera(40, 16 / 9, 0.1, 200);
	let drawn: PerspectiveCamera | undefined;
	const seen = ({ eye, to, fov }: Seen) => {
		camera.position.set(...eye);
		camera.fov = fov;
		camera.lookAt(...to);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();
		drawn = camera;
	};
	const makers = createMakers(await people());
	const all: Makers["stages"] = Object.fromEntries(
		Object.keys(makers.stages).map((like) => [
			like,
			(_, { name = like, plan }) => {
				const levels = plan?.made?.levels ?? [];
				const own = bare(
					groundOf(name) ?? {
						groundAt: (x, z) => highAt(levels, [x, z]),
						waterAt: () => 0,
					},
					seen,
				);
				stages.set(name, own);
				return own;
			},
		]),
	);
	const show = createShow({
		renderer: { domElement: new Canvas() } as unknown as WebGLRenderer,
		registered,
		makers: { ...makers, stages: all },
	});
	await show.put(judged, 0);
	return { stages, show, camera: () => drawn };
}
