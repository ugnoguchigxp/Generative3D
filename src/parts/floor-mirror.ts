/** What a polished floor or still water shows of what stands on it: the picture upside down, as it is seen from under the floor. */
import {
	DataTexture,
	type Object3D,
	PerspectiveCamera,
	Plane,
	type Scene,
	type Texture,
	Vector2,
	Vector3,
	Vector4,
	HalfFloatType,
	WebGLRenderTarget,
	type WebGLRenderer,
} from "three";

/** `share`: so much of the picture's width and height it has; slabs blur it anyway. */
export function createMirror(renderer: WebGLRenderer, share = 0.4) {
	const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
	const under = new PerspectiveCamera();
	const none = new DataTexture(new Uint8Array(4), 1, 1);
	none.needsUpdate = true;
	const uniforms = {
		uMirror: { value: target.texture as Texture },
		uMirrorAt: { value: new Vector4(0, 0, 1, 1) },
	};
	const [size, to, plane, q] = [
		new Vector2(),
		new Vector3(),
		new Plane(),
		new Vector4(),
	];
	return {
		uniforms,
		/** Before the picture: for a floor `y` high, or none; without what `unseen` has. */
		render(
			scene: Scene,
			camera: PerspectiveCamera,
			y: number | undefined,
			unseen: readonly Object3D[],
		) {
			const { value: at } = uniforms.uMirrorAt;
			at.y = 0;
			renderer.getDrawingBufferSize(size);
			if (y === undefined || camera.position.y <= y + 0.05) return;
			const [w, h] = [Math.ceil(size.x * share), Math.ceil(size.y * share)];
			if (target.width !== w || target.height !== h) target.setSize(w, h);
			camera.getWorldDirection(to);
			under.position.set(
				camera.position.x,
				2 * y - camera.position.y,
				camera.position.z,
			);
			under.up.set(0, 1, 0);
			under.lookAt(
				under.position.x + to.x,
				under.position.y - to.y,
				under.position.z + to.z,
			);
			under.updateMatrixWorld();
			under.projectionMatrix.copy(camera.projectionMatrix);
			// Nothing under the floor is seen: the near plane of its camera lies on it (after E. Lengyel).
			plane
				.setComponents(0, 1, 0, -(y + 0.01))
				.applyMatrix4(under.matrixWorldInverse);
			const e = under.projectionMatrix.elements;
			q.set(
				(Math.sign(plane.normal.x) + e[8]!) / e[0]!,
				(Math.sign(plane.normal.y) + e[9]!) / e[5]!,
				-1,
				(1 + e[10]!) / e[14]!,
			);
			const by =
				2 /
				(plane.normal.x * q.x +
					plane.normal.y * q.y +
					plane.normal.z * q.z +
					plane.constant * q.w);
			[e[2], e[6], e[10], e[14]] = [
				plane.normal.x * by,
				plane.normal.y * by,
				plane.normal.z * by + 1,
				plane.constant * by,
			];
			under.projectionMatrixInverse.copy(under.projectionMatrix).invert();
			const [before, alpha] = [
				renderer.getRenderTarget(),
				renderer.getClearAlpha(),
			];
			const shown = unseen.filter((it) => it.visible);
			for (const it of shown) it.visible = false;
			// (It cannot be read while it is drawn.)
			uniforms.uMirror.value = none;
			renderer.setClearAlpha(0);
			renderer.setRenderTarget(target);
			renderer.clear();
			renderer.render(scene, under);
			renderer.setRenderTarget(before);
			renderer.setClearAlpha(alpha);
			for (const it of shown) it.visible = true;
			uniforms.uMirror.value = target.texture;
			at.set(y, 1, 1 / size.x, 1 / size.y);
		},
		dispose() {
			target.dispose();
			none.dispose();
		},
	};
}
