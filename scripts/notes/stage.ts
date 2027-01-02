/** Where the example of a model that no script can name yet is shown (./example.ts): a floor by day, and a camera that has all of it. */
import * as T from "three";

export function staged(
	renderer: T.WebGLRenderer,
	aspect: number,
	/** Seconds that it runs before it is shown from all sides, a second each. */
	runs: number,
	views: readonly (readonly number[])[],
) {
	renderer.shadowMap.enabled = true;
	const scene = new T.Scene();
	scene.background = new T.Color(0xaeb8b8);
	const camera = new T.PerspectiveCamera(30, aspect);
	const own = new Set<T.Object3D>();
	const middle = new T.Vector3();
	let far = 1;
	const box = () => {
		const all = new T.Box3();
		for (const it of scene.children) if (!own.has(it)) all.expandByObject(it);
		return all;
	};
	const look = (from: readonly number[], times: number, at: T.Vector3) => {
		const [x = 0, y = 0, z = 0] = from;
		camera.position
			.set(x, y, z)
			.multiplyScalar(far * times)
			.add(at);
		camera.lookAt(at);
	};
	return {
		scene,
		/** Once the example has put in what it has. */
		ready() {
			const all = box();
			all.getCenter(middle);
			far = all.getSize(new T.Vector3()).length() || 1;
			camera.near = far / 100;
			camera.far = far * 60;
			camera.updateProjectionMatrix();
			const sun = new T.DirectionalLight(0xfff2dd, 2.6);
			sun.position.set(far, far * 2, far).add(middle);
			sun.target.position.copy(middle);
			sun.castShadow = true;
			Object.assign(sun.shadow.camera, {
				left: -far,
				right: far,
				top: far,
				bottom: -far,
				far: far * 6,
			});
			const floor = new T.Mesh(
				new T.PlaneGeometry(far * 40, far * 40),
				new T.MeshStandardMaterial({ color: 0x9a917c }),
			);
			floor.rotation.x = -Math.PI / 2;
			floor.receiveShadow = true;
			const sky = new T.HemisphereLight(0xdfe8ee, 0x80765f, 1.4);
			for (const it of [sun, sun.target, floor, sky]) own.add(it);
			scene.add(...own);
		},
		second: (time: number) => (time < runs ? time : 1),
		draw(time: number) {
			const view = views[Math.floor(time - runs)];
			if (view) look(view, 2, box().getCenter(new T.Vector3()));
			else look([1.1, 0.45, 1.5], 1, middle);
			renderer.render(scene, camera);
		},
		size: () =>
			box()
				.getSize(new T.Vector3())
				.toArray()
				.map((it) => it.toFixed(2))
				.join(" × "),
	};
}
