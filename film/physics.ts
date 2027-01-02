import { Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clipAt } from "./animation";

/** One baked animation. Load in create(), then call set(localSeconds) in draw(). */
export async function physicsClip(input: URL | ArrayBuffer) {
	const loader = new GLTFLoader();
	const { scene, animations } =
		input instanceof URL
			? await loader.loadAsync(input.href)
			: await loader.parseAsync(input, "");
	const clip = animations[0];
	if (
		animations.length !== 1 ||
		!clip ||
		!(clip.duration > 0) ||
		!clip.validate()
	) {
		throw Error("物理計算した動きを1つ含む GLB が必要です。");
	}
	const player = clipAt(scene, clip);
	player.set(0);
	return {
		object: scene,
		duration: clip.duration,
		set: player.set,
		dispose() {
			player.dispose();
			scene.removeFromParent();
			scene.traverse((mesh) => {
				if (mesh instanceof Mesh) {
					mesh.geometry.dispose();
					for (const m of Array.isArray(mesh.material)
						? mesh.material
						: [mesh.material])
						m.dispose();
				}
			});
		},
	};
}
