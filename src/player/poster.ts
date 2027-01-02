/**
 * How a work is announced: over a picture of what it is about, somebody near the lens on the left who comes to look at
 * that, and its title on the right in two rows, the second large and golden. All of it is there from the first picture
 * on, for that is what is seen of a film in a list. It is drawn over whatever the renderer has drawn last.
 */
import {
	Camera,
	CanvasTexture,
	Color,
	DirectionalLight,
	HemisphereLight,
	Mesh,
	MeshLambertMaterial,
	NoToneMapping,
	PCFShadowMap,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	Vector2,
	Vector3,
	type WebGLRenderer,
} from "three";
import type { PersonNow } from "../play";
import type { Around, PersonDrawn, Seen } from "./drawn";

/** The title in two rows, and what stands small at the foot: a name, a place, the years. */
export type Announced = { lead: string; main: string; under?: string };
export type Mood = NonNullable<PersonNow["feels"]>["mood"];

export const CREAM = "#fff0cd";
export const GOLD = "#f4b75e";
const FACE = '"Hiragino Mincho ProN","Yu Mincho",serif';
/** Rows on a picture of 1920 by 1080, and on an upright one of 1080 by 1920: the middle, how wide, how large at the most, and from where to where the picture is darkened for them. */
const WIDE = { size: [1920, 1080], x: 1261, top: 130, wide: 1130, foot: 949 };
const TALL = { size: [1080, 1920], x: 540, top: 190, wide: 960, foot: 1770 };
const [LEAD, MAIN, UNDER] = [81, 150, 39];

const layoutOf = (width: number, height: number) =>
	width < height ? TALL : WIDE;

/** The rows, over all that is seen. */
export function drawTitle(
	c: CanvasRenderingContext2D,
	{ lead, main, under }: Announced,
) {
	const { width, height } = c.canvas;
	const { size, x, top, wide, foot } = layoutOf(width, height);
	const scale = Math.min(width / size[0]!, height / size[1]!);
	c.save();
	c.setTransform(
		scale,
		0,
		0,
		scale,
		(width - size[0]! * scale) / 2,
		(height - size[1]! * scale) / 2,
	);
	c.textAlign = "center";
	c.textBaseline = "middle";
	c.shadowColor = "#0a213b";
	c.shadowBlur = 16 * scale;
	c.shadowOffsetY = 3 * scale;
	const fitted = (text: string, most: number) => {
		c.font = `600 100px ${FACE}`;
		return Math.min(most, (100 * wide) / c.measureText(text).width);
	};
	const row = (text: string, y: number, size: number, colour: string) => {
		c.font = `600 ${size}px ${FACE}`;
		c.fillStyle = colour;
		c.fillText(text, x, y);
	};
	const large = fitted(main, MAIN);
	const small = Math.min(fitted(lead, LEAD), 0.75 * large);
	row(lead, top + small / 2, small, CREAM);
	row(main, top + 1.2 * small + 0.62 * large, large, GOLD);
	if (under) row(under, foot, fitted(under, UNDER), CREAM);
	c.restore();
}

/** Darkens what is behind the rows and at the edges, so that they are read on any picture. */
function drawShade(c: CanvasRenderingContext2D, night: boolean) {
	const { width: w, height: h } = c.canvas;
	const over = (shade: CanvasGradient, from: number) => {
		shade.addColorStop(0, `rgba(9,19,40,${from})`);
		shade.addColorStop(1, "rgba(9,19,40,0)");
		c.fillStyle = shade;
		c.fillRect(0, 0, w, h);
	};
	over(c.createLinearGradient(0, 0, 0, 0.52 * h), night ? 0.62 : 0.7);
	over(c.createLinearGradient(0, h, 0, 0.7 * h), 0.66);
	over(c.createLinearGradient(0, 0, 0.42 * w, 0), 0.5);
	over(c.createLinearGradient(w, 0, 0.86 * w, 0), 0.36);
}

/** A canvas over all of the picture, that is drawn anew when that has another size. */
function sheet() {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d")!;
	const texture = new CanvasTexture(canvas);
	texture.premultiplyAlpha = true;
	texture.generateMipmaps = false;
	const material = new ShaderMaterial({
		uniforms: { uSheet: { value: texture } },
		vertexShader:
			"varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
		fragmentShader:
			"uniform sampler2D uSheet;\nvarying vec2 vAt;\nvoid main() { gl_FragColor = texture2D(uSheet, vAt); }",
		transparent: true,
		premultipliedAlpha: true,
		depthTest: false,
		depthWrite: false,
	});
	const mesh = new Mesh(new PlaneGeometry(2, 2), material);
	mesh.frustumCulled = false;
	const scene = new Scene();
	scene.add(mesh);
	return {
		scene,
		fit(
			width: number,
			height: number,
			draw: (c: CanvasRenderingContext2D) => void,
		) {
			if (canvas.width === width && canvas.height === height) return;
			[canvas.width, canvas.height] = [width, height];
			texture.dispose();
			draw(context);
			texture.needsUpdate = true;
		},
		dispose() {
			texture.dispose();
			material.dispose();
			mesh.geometry.dispose();
		},
	};
}

/** GLSL that changes `outgoingLight`: `posterN` is the way a face looks, `uDay` 1 by day. */
const EDGE = /* glsl */ `
			vec3 posterV = normalize(vViewPosition);
			float posterEdge = 1. - clamp(dot(posterN, posterV), 0., 1.);
			// What is turned to the sky behind them has a cool edge along the back, and a faint warm one before.
			float posterBack = smoothstep(.05, .30, dot(posterN, normalize(vec3(-.86, .42, -.28))));
			outgoingLight += (diffuseColor.rgb * .85 + .035) * mix(vec3(.42,.78,1.25), vec3(.62,.86,1.15), uDay)
				* smoothstep(.62, .72, posterEdge) * posterBack * (1. - .85 * shadeSoft)
				// (Not on the inside of long hair.)
				* (gl_FrontFacing ? 1. : 0.);
			float posterSide = smoothstep(.04, .76, dot(posterN, normalize(vec3(.75, .57, .33))));
			outgoingLight += (diffuseColor.rgb * .9 + .1) * mix(vec3(.30,.19,.08), vec3(.34,.20,.09), uDay) * pow(posterEdge, 2.5) * posterSide;`;
/** Light along the side of a face and a cap that is turned to what is behind them, as from a sky. */
function edged({ object }: PersonDrawn, day: { value: number }) {
	const own = new Set<MeshLambertMaterial>();
	object.traverse((it) => {
		if (it instanceof Mesh && it.material instanceof MeshLambertMaterial)
			own.add(it.material);
	});
	for (const material of own) {
		const before = material.onBeforeCompile.bind(material);
		const key = material.customProgramCacheKey();
		material.customProgramCacheKey = () => `${key}-poster`;
		material.onBeforeCompile = (shader, renderer) => {
			before(shader, renderer);
			shader.uniforms.uDay = day;
			shader.fragmentShader = `uniform float uDay;\n${shader.fragmentShader.replace(
				"#include <opaque_fragment>",
				/* glsl */ `
				vec3 posterN = normalize(normal);
				${EDGE}
				#include <opaque_fragment>`,
			)}`;
		};
		material.needsUpdate = true;
	}
}

const absent = (name: string): never => {
	throw new Error(`${name} is not on the poster`);
};
/** Seconds after which they look where the title's picture is, and in which they get there. */
const TURNS = { at: 1.1, long: 0.5 };
const eased = (x: number) => {
	const p = Math.max(0, Math.min(1, x));
	return p * p * (3 - 2 * p);
};
/** Metres round the middle of a head for which the lens is so far off as is written below. */
const HEAD = 0.125;

/** Where the lens is from the middle of a head, and what it looks at: metres aside, up and before it. */
const LENS = { from: [-0.42, -0.005, 1.1], to: [0.295, -0.062] } as const;
/** Whoever has something on their mind is lit more from the side, with more of their face in shade. */
const heavy: readonly Mood[] = [
	"grave",
	"troubled",
	"angry",
	"blazing",
	"sad",
	"pained",
];

/**
 * Puts up the lamps for somebody in such a mood, and says how to have them by night or day. The light comes from over
 * what the title is about and leaves the near jaw in shade; it throws shadows, is warm and has a cool shade.
 */
function lampsFor(scene: Scene, hero: PersonDrawn, feels: Mood) {
	const key = new DirectionalLight();
	// (What has no shade drawn of its own is lit by the sky as well.)
	const sky = new HemisphereLight(0xc4d6ee, 0xb99a80, 1.1);
	if (heavy.includes(feels)) key.position.set(2.05, 2.75, 3.05);
	else key.position.set(1.4, 2.7, 3.45);
	key.target = hero.object;
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.bias = -0.0006;
	key.shadow.normalBias = 0.004;
	key.shadow.radius = 1.5;
	// (All that is seen of them: from their chest up.)
	const { eyes } = hero;
	Object.assign(key.shadow.camera, {
		left: -0.45 * eyes,
		right: 0.45 * eyes,
		top: 1.25 * eyes,
		bottom: 0.3 * eyes,
		near: 0.5,
		far: 9,
	});
	key.shadow.camera.updateProjectionMatrix();
	// (By this a face turned to it has just its own colour.)
	key.intensity = Math.PI;
	scene.add(key, sky);
	return (night: boolean) =>
		hero.lit?.(
			night
				? {
						light: [1.13, 1.03, 0.89],
						shade: [0.69, 0.78, 0.96],
						skin: [0.65, 0.71, 0.84],
						blush: 0.8,
						side: -1,
					}
				: {
						light: [1.11, 1.04, 0.96],
						shade: [0.78, 0.86, 1],
						skin: [0.72, 0.77, 0.88],
						blush: 0.7,
						side: -1,
					},
		);
}

/** Who stands near the lens, lit by lights of their own. */
function foreground(hero: PersonDrawn, feels: Mood) {
	const scene = new Scene();
	const day = { value: 0 };
	const lamps = lampsFor(scene, hero, feels);
	scene.add(hero.object);
	edged(hero, day);
	const { from, to } = LENS;
	const camera = new PerspectiveCamera(27, 1, 0.05, 20);
	const seen: Readonly<Record<string, Vector3>> = {
		before: new Vector3(1.48, hero.eyes - 0.92, 3),
		it: new Vector3(1.85, hero.eyes + 0.05, 5.2),
	};
	const around: Around = {
		groundAt: () => 0,
		seen: (name) => (seen[name] ?? absent(name)).clone(),
		prop: absent,
		lying: absent,
		worn: absent,
		reach: absent,
		stature: absent,
		facing: absent,
		feels: absent,
		sits: () => false,
		still: true,
	};
	return {
		scene,
		camera,
		light(night: boolean) {
			day.value = night ? 0.78 : 1;
			lamps(night);
		},
		set(second: number, part: number, aspect: number) {
			hero.stand(
				{
					at: [0, 0],
					yaw: 0.05,
					looks: {
						at: "it",
						before: "before",
						how: eased((second - TURNS.at) / TURNS.long),
					},
					feels: { mood: feels, before: feels, how: 1, since: second + 1 },
				},
				second,
				around,
			);
			hero.object.visible = true;
			hero.object.updateMatrixWorld(true);
			const {
				at: [x, y, z],
				round,
			} = hero.head();
			const k = round / HEAD;
			const tall = aspect < 1;
			const back = tall ? 1.7 : 1;
			camera.position.set(
				x + from[0] * k * back,
				y + from[1] * k,
				z + (from[2] * back - 0.046 * eased(part)) * k,
			);
			camera.fov = 27;
			camera.aspect = aspect;
			camera.updateProjectionMatrix();
			camera.lookAt(
				x + (tall ? 0.06 : to[0]) * k,
				y + (tall ? 0.09 : to[1]) * k,
				z + 0.103 * k,
			);
		},
	};
}

/**
 * The same lens, turned and wider, so that what was in the middle of its picture is below the title and as much smaller.
 * `part`: how much of the time is over that it is seen for, 0 to 1; it comes a little nearer in that.
 */
export function besides(
	{ eye, to, fov, near }: Seen,
	aspect: number,
	part: number,
): Seen {
	const tall = aspect < 1;
	const [across, up, share] = tall
		? [0.16, 0.1, (1.6 * aspect) / (16 / 9)]
		: [0.36, -0.2, 0.5];
	const half = Math.tan((fov * Math.PI) / 360) / (share! * (1 + 0.06 * part));
	const from = new Vector3(...eye);
	const line = new Vector3(...to).sub(from);
	const far = line.length();
	const flat = Math.hypot(line.x, line.z);
	const pitch = Math.atan2(line.y, flat) - Math.atan(up! * half);
	const yaw = Math.atan2(line.x, line.z) + Math.atan(across! * half * aspect);
	const at = new Vector3(
		Math.sin(yaw) * Math.cos(pitch),
		Math.sin(pitch),
		Math.cos(yaw) * Math.cos(pitch),
	)
		.multiplyScalar(far)
		.add(from);
	return {
		eye,
		to: [at.x, at.y, at.z],
		fov: (Math.atan(half) * 360) / Math.PI,
		...(near !== undefined && { near }),
	};
}

/** Make the foreground actor once with the title's closed-mouth expression. */
export function createPoster(
	renderer: WebGLRenderer,
	{
		hero: makeHero,
		feels = "calm",
		...words
	}: Announced & {
		hero(mood: Mood): PersonDrawn;
		feels?: Mood;
	},
) {
	const hero = makeHero(feels);
	const front = foreground(hero, feels);
	const [shade, title] = [sheet(), sheet()];
	const flat = new Camera();
	const size = new Vector2();
	const clear = new Color();
	let lit: boolean | undefined;
	/** Has the lamps throw shadows meanwhile. */
	const shadowed = <T>(draw: () => T) => {
		const { shadowMap: map } = renderer;
		const { enabled, type, autoUpdate } = map;
		Object.assign(map, { enabled: true, type: PCFShadowMap, autoUpdate: true });
		const out = draw();
		Object.assign(map, { enabled, type, autoUpdate });
		return out;
	};
	return {
		/** Gets the graphics card ready for whoever stands there. */
		prepare: () =>
			shadowed(() => renderer.compileAsync(front.scene, front.camera)),
		/** `part`: how much of the time is over that it is seen for, 0 to 1. */
		over(second: number, part: number, night: boolean) {
			renderer.getDrawingBufferSize(size);
			const { x: width, y: height } = size;
			shade.fit(width, height, (c) => drawShade(c, night));
			title.fit(width, height, (c) => drawTitle(c, words));
			if (lit !== night) front.light((lit = night));
			front.set(second, part, width / height);
			const { autoClear, toneMapping } = renderer;
			const alpha = renderer.getClearAlpha();
			renderer.getClearColor(clear);
			renderer.autoClear = false;
			renderer.toneMapping = NoToneMapping;
			renderer.setRenderTarget(null);
			renderer.render(shade.scene, flat);
			renderer.clearDepth();
			shadowed(() => renderer.render(front.scene, front.camera));
			renderer.render(title.scene, flat);
			renderer.autoClear = autoClear;
			renderer.toneMapping = toneMapping;
			renderer.setClearColor(clear, alpha);
		},
		dispose() {
			shade.dispose();
			title.dispose();
			front.scene.traverse((it) => {
				if (it instanceof DirectionalLight) it.dispose();
			});
			hero.dispose();
		},
	};
}
export type Poster = ReturnType<typeof createPoster>;
