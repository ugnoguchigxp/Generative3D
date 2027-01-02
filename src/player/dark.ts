/** Has a picture go dark once it has been drawn, whatever drew it. */
import {
	Camera,
	Mesh,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	type WebGLRenderer,
} from "three";

export function createDark(renderer: WebGLRenderer) {
	const much = { value: 0 };
	let made: { scene: Scene; camera: Camera; own: Mesh } | undefined;
	const make = () => {
		const material = new ShaderMaterial({
			uniforms: { uMuch: much },
			vertexShader:
				"void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
			fragmentShader:
				"uniform float uMuch;\nvoid main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uMuch); }",
			transparent: true,
			depthTest: false,
			depthWrite: false,
		});
		const own = new Mesh(new PlaneGeometry(2, 2), material);
		own.frustumCulled = false;
		const scene = new Scene();
		scene.add(own);
		return { scene, camera: new Camera(), own };
	};
	return {
		/** 0: the picture is as it was drawn; at 1 nothing of it is left. */
		over(by: number) {
			if (by <= 0) return;
			much.value = Math.min(1, by);
			made ??= make();
			const { autoClear } = renderer;
			renderer.autoClear = false;
			renderer.setRenderTarget(null);
			renderer.render(made.scene, made.camera);
			renderer.autoClear = autoClear;
		},
		dispose() {
			if (!made) return;
			made.own.geometry.dispose();
			(made.own.material as ShaderMaterial).dispose();
			made = undefined;
		},
	};
}
