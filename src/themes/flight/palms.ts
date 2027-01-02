import { palmMesh } from "../../parts/archipelago/palms";
import type { Palm } from "../../algorithms/archipelago";
import { reefSite, SPAN } from "./reefs";
import type { HeightAt } from "../../parts/dunes";
import { PALM, PALMS, SHADE_SPAN, palmsOf, type Oasis } from "./oasis";
import { air, flightMetal, header, shadowGlsl } from "./shaders";

/**
 * The date palms of the oases: one trunk and one crown of arching fronds, drawn once for each palm.
 * Their shade is drawn from above, along the sun's rays onto the level ground of the hollow, into a
 * small picture that the ground's surface reads.
 */

/** Metres from the eye the palms are drawn to, and from where their crowns are the simple ones. */
export const PALMS_SEEN = 9000;
const SIMPLE = 1500;
/** Cells a side of the picture of their shade, and how near the eye it is drawn, metres. */
const SHADE_SIZE = 512;
export const SHADED = 3500;

/** A palm's corner in the oasis' own places: metres from its middle, and from sea level up. */
const standing = /* glsl */ `
layout(location = 0) in vec4 aPart;
layout(location = 1) in vec4 aFace;
layout(location = 2) in vec4 aPlace;
layout(location = 3) in vec4 aLook;
vec3 turned(vec3 v) {
	return vec3(v.x * aLook.x - v.z * aLook.y, v.y, v.x * aLook.y + v.z * aLook.x);
}
/** Above the ground at its foot. */
vec3 palmPart() {
	float up = aPart.w > 0.5 ? 1.0 : aPart.y;
	vec3 v = aPart.w > 0.5 ? aPart.xyz * aLook.w : vec3(aPart.x, 0.0, aPart.z);
	v.x += aLook.z * up * up;
	v.y += aPlace.w * up;
	return turned(v);
}
`;

export const palmVertex = /* glsl */ `${header}
uniform mat4 uViewProj;
uniform vec3 uCam;
uniform vec3 uSunDir;
/** The oasis' middle (x, z). */
uniform vec2 uGroveAt;
uniform bool uTropical;
out vec3 vPos;
out vec3 vFace;
out vec2 vLeaf;
out float vShadow;
${standing}
${shadowGlsl("desert")}
void main() {
	vec3 foot = vec3(uGroveAt.x + aPlace.x, aPlace.y, uGroveAt.y + aPlace.z);
	vec3 part = palmPart();
	if(uTropical)part*=1.-smoothstep(1250.,1580.,length(foot.xz-uCam.xz));
 vPos = foot + part;
	vFace = turned(aFace.xyz);
	// How deep in the crown: the heart of it is dark.
	vLeaf = vec2(aFace.w, aPart.w > 0.5 ? clamp(length(aPart.xyz) / 3.2, 0.0, 1.0) : -1.0);
	vShadow = sunShadow(foot.xz);
	gl_Position = uViewProj * vec4(vPos - uCam, 1.0);
}
`;

export const palmFragment = /* glsl */ `${header}
in vec3 vPos;
in vec3 vFace;
in vec2 vLeaf;
in float vShadow;
uniform vec3 uCam;
uniform float uFar;
uniform bool uTropical;
out vec4 colour;
${air}
${flightMetal}
void main() {
	vec3 toEye = uCam - vPos;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec3 n = normalize(vFace);
	bool leaf = vLeaf.y >= 0.0;
	// A leaf lit from behind glows through; both its sides are the same.
	float facing = dot(n, uSunDir);
	float lit = leaf ? 0.25 + 0.5 * abs(facing) + 0.25 * max(facing, 0.0) : max(facing, 0.0) * 0.8 + 0.1;
	vec3 albedo = leaf
		? mix(vec3(0.15, 0.125, 0.06), mix(vec3(0.062, 0.088, 0.032), vec3(0.1, 0.125, 0.045), vLeaf.x), smoothstep(0.0, 0.22, vLeaf.x))
		: vec3(0.17, 0.125, 0.085);
	if(uTropical && leaf)albedo*=vec3(1.06,1.58,1.18);
 float open = leaf ? mix(0.35, 1.0, vLeaf.y) : 0.6;
	vec3 c = albedo * (sunLight() * lit * vShadow * mix(0.55, 1.0, open) + ambientOn(vec3(0.0, leaf ? 0.6 : 0.0, 0.0)) * open);
	if (uPolished) c = polishedLand(albedo,n,view,vShadow,alloyFinish(n,0.32),vec4(0.0)) * open;
	float fog = 1.0 - exp(-airDepth(uCam, -view, dist));
	fog = max(fog, smoothstep(uFar * 0.6, uFar * 0.97, length(toEye.xz)));
	colour = vec4(mix(c, hazeColour(-view), fog), dist);
}
`;

/** The palms seen along the sun's rays, laid on the ground: their shade. */
export const shadeVertex = /* glsl */ `${header}
uniform vec3 uSunDir;
${standing}
void main() {
	vec3 part = palmPart();
	vec2 along = uSunDir.xz / max(uSunDir.y, 0.16);
	gl_Position = vec4((aPlace.xz + part.xz - along * part.y) / ${SHADE_SPAN / 2}.0, 0.0, 1.0);
}
`;
export const shadeFragment = /* glsl */ `${header}
out vec4 colour;
void main() {
	colour = vec4(1.0);
}
`;

/** The oases' palms on the graphics card: those of the nearest one, planted anew as it changes. */
export function createPalms(gl: WebGL2RenderingContext) {
	const places = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, places);
	gl.bufferData(gl.ARRAY_BUFFER, PALMS * PALM * 4, gl.DYNAMIC_DRAW);
	const meshes = [palmMesh(26, 5), palmMesh(9, 3)].map((mesh) => {
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		const corners = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, corners);
		gl.bufferData(gl.ARRAY_BUFFER, mesh.corners, gl.STATIC_DRAW);
		for (const i of [0, 1]) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
		}
		gl.bindBuffer(gl.ARRAY_BUFFER, places);
		for (const i of [0, 1]) {
			gl.enableVertexAttribArray(2 + i);
			gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, PALM * 4, i * 16);
			gl.vertexAttribDivisor(2 + i, 1);
		}
		const triangles = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);
		gl.bindVertexArray(null);
		return { vao, corners, triangles, count: mesh.triangles.length };
	});
	const shade = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, shade);
	gl.texStorage2D(
		gl.TEXTURE_2D,
		Math.log2(SHADE_SIZE) + 1,
		gl.R8,
		SHADE_SIZE,
		SHADE_SIZE,
	);
	for (const [name, value] of [
		[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
		[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
		[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
		[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
	] as const)
		gl.texParameteri(gl.TEXTURE_2D, name, value);
	const frame = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		shade,
		0,
	);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	/** The oasis whose palms are planted, how many, and the sun their shade was last drawn for. */
	let planted: Oasis | string | undefined;
	let count = 0;
	let shadeOf = "";
	return {
		shade,
		/** The shade texture follows the eye in fixed steps. Plant on both sides of a cell boundary. */
		islands(trees: Map<number, Palm[]>, eyeX: number, eyeZ: number) {
			const x = Math.round(eyeX / 128) * 128,
				z = Math.round(eyeZ / 128) * 128;
			const key = `${x} ${z}`;
			if (planted !== key) {
				const data: number[] = [];
				for (
					let i = Math.round((x - 1700) / SPAN);
					i <= Math.round((x + 1700) / SPAN);
					i++
				)
					for (
						let j = Math.round((z - 1700) / SPAN);
						j <= Math.round((z + 1700) / SPAN);
						j++
					) {
						const site = reefSite(i, j);
						for (const t of trees.get(site.index)!) {
							const dx = site.x - x + site.c * t.x - site.s * t.z,
								dz = site.z - z + site.s * t.x + site.c * t.z;
							if (dx * dx + dz * dz > 1700 ** 2) continue;
							const yaw = t.yaw + Math.asin(site.s);
							data.push(
								dx,
								t.y - 1.25,
								dz,
								t.size + 1.25,
								Math.cos(yaw),
								Math.sin(yaw),
								t.size * t.lean,
								t.crown,
							);
						}
					}
				gl.bindBuffer(gl.ARRAY_BUFFER, places);
				gl.bufferData(
					gl.ARRAY_BUFFER,
					4 * Math.max(data.length, PALMS * PALM),
					gl.DYNAMIC_DRAW,
				);
				gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
				planted = key;
				count = data.length / PALM;
				shadeOf = "";
			}
			return { x, z };
		},
		/** Plants the oasis' palms, if they are not those already there. */
		plant(oasis: Oasis, ground: HeightAt) {
			if (planted === oasis) return;
			planted = oasis;
			shadeOf = "";
			const palms = palmsOf(oasis, ground);
			count = palms.length / PALM;
			gl.bindBuffer(gl.ARRAY_BUFFER, places);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, palms);
		},
		/** Draws their shade for the program in use, if the sun has moved since. Returns whether it drew. */
		shadow(
			program: WebGLProgram,
			at: WebGLUniformLocation,
			sun: readonly number[],
		) {
			const key = sun.map((v) => v.toFixed(3)).join(" ");
			if (key === shadeOf) return;
			shadeOf = key;
			gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
			gl.viewport(0, 0, SHADE_SIZE, SHADE_SIZE);
			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.CULL_FACE);
			gl.clearColor(0, 0, 0, 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.useProgram(program);
			gl.uniform3fv(at, sun);
			const { vao, count: corners } = meshes[0]!;
			gl.bindVertexArray(vao);
			gl.drawElementsInstanced(
				gl.TRIANGLES,
				corners,
				gl.UNSIGNED_SHORT,
				0,
				count,
			);
			gl.bindTexture(gl.TEXTURE_2D, shade);
			gl.generateMipmap(gl.TEXTURE_2D);
		},
		/** Draws them for the program in use, as seen from `far` metres off. */
		draw(far: number) {
			const { vao, count: corners } =
				meshes[far > SIMPLE || typeof planted === "string" ? 1 : 0]!;
			gl.bindVertexArray(vao);
			gl.drawElementsInstanced(
				gl.TRIANGLES,
				corners,
				gl.UNSIGNED_SHORT,
				0,
				count,
			);
		},
		dispose() {
			for (const { vao, corners, triangles } of meshes) {
				gl.deleteVertexArray(vao);
				gl.deleteBuffer(corners);
				gl.deleteBuffer(triangles);
			}
			gl.deleteBuffer(places);
			gl.deleteFramebuffer(frame);
			gl.deleteTexture(shade);
		},
	};
}
