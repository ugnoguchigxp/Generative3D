import { type Palm, reefGrid } from "../../algorithms/archipelago";
import type { Program } from "../../parts/backdrop-gl";
import { makeReefs, type ReefMaps } from "../../parts/archipelago/stock";
import { asTheyLie, createPictureStack } from "../../parts/picture-stack";
import { reefOrders, reefSite, setReef, SPAN } from "./reefs";

const side = 20,
	n = reefGrid.cells;

export function reefTextures(gl: WebGL2RenderingContext) {
	const layers = reefOrders.length;
	const maps = createPictureStack(gl, {
		side: n,
		layers,
		wrap: gl.CLAMP_TO_EDGE,
		anisotropy: null,
	});
	const trees = new Map<number, Palm[]>();
	let stop: (() => void) | undefined;
	let masks: WebGLTexture | undefined;
	const sites = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, sites);
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, side, side);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	let shown = "";
	function take(index: number, made: ReefMaps) {
		if (gl.isContextLost()) return;
		maps.put(index, made.levels);
		setReef(index, made.height);
		trees.set(index, made.palms);
		const target = gl.TEXTURE_2D_ARRAY;
		if (!masks) {
			masks = gl.createTexture();
			gl.bindTexture(target, masks);
			gl.texStorage3D(target, 1, gl.RG8, n, n, layers);
			gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
				gl.texParameteri(target, axis, gl.CLAMP_TO_EDGE);
		}
		gl.bindTexture(target, masks);
		gl.texSubImage3D(
			target,
			0,
			0,
			0,
			index,
			n,
			n,
			1,
			gl.RG,
			gl.UNSIGNED_BYTE,
			made.masks,
		);
	}
	return {
		trees,
		get whole() {
			return trees.size === layers;
		},
		make(done: () => void, failed: () => void) {
			if (trees.size === layers) {
				done();
				return;
			}
			if (stop) return;
			let pending = true;
			const cancel = makeReefs(
				reefOrders,
				(index, made: ReefMaps) => {
					take(index, made);
					if (trees.size === layers) {
						stop = undefined;
						pending = false;
						done();
					}
				},
				() => {
					stop = undefined;
					pending = false;
					failed();
				},
			);
			if (pending) stop = cancel;
		},
		set(at: Program["at"], x: number, z: number, fromX: number, fromZ: number) {
			const i = Math.round((x + fromX) / SPAN) - side / 2,
				j = Math.round((z + fromZ) / SPAN) - side / 2;
			const key = `${i} ${j} ${fromX} ${fromZ}`;
			gl.activeTexture(gl.TEXTURE10);
			gl.bindTexture(gl.TEXTURE_2D, sites);
			if (shown !== key) {
				const data = new Float32Array(side * side * 4);
				for (let k = 0; k < side * side; k++) {
					const site = reefSite(i + (k % side), j + Math.floor(k / side));
					data.set([site.x - fromX, site.z - fromZ, site.s, site.index], 4 * k);
				}
				asTheyLie(gl);
				gl.texSubImage2D(
					gl.TEXTURE_2D,
					0,
					0,
					0,
					side,
					side,
					gl.RGBA,
					gl.FLOAT,
					data,
				);
				shown = key;
			}
			gl.uniform1i(at.uSites!, 10);
			gl.uniform3f(
				at.uSiteCells!,
				(i - 0.5) * SPAN - fromX,
				(j - 0.5) * SPAN - fromZ,
				SPAN,
			);
			gl.activeTexture(gl.TEXTURE9);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, maps.texture!);
			gl.uniform1i(at.uMassifs!, 9);
			if (at.uReefMasks) {
				gl.activeTexture(gl.TEXTURE12);
				gl.bindTexture(gl.TEXTURE_2D_ARRAY, masks!);
				gl.uniform1i(at.uReefMasks, 12);
			}
			gl.activeTexture(gl.TEXTURE0);
		},
		stop() {
			stop?.();
			stop = undefined;
		},
		dispose() {
			maps.dispose();
			gl.deleteTexture(sites);
			if (masks) gl.deleteTexture(masks);
			trees.clear();
		},
	};
}

/** A cell holds one rotated field. All lookups are relative to the same tile as the camera. */
export const reefGlsl = /* glsl */ `
uniform highp sampler2DArray uMassifs;
uniform highp sampler2DArray uReefMasks;
uniform sampler2D uSites;
uniform vec3 uSiteCells;
vec3 reefUV(vec2 p,out mat2 turn){
 vec4 site=texelFetch(uSites,ivec2(floor((p-uSiteCells.xy)/uSiteCells.z)),0);
 float s=site.z,c=sqrt(1.-s*s);
 turn=mat2(c,-s,s,c);
 return vec3(turn*(p-site.xy)/${reefGrid.metres}.+.5,site.w);
}
vec2 reefAt(vec2 p){
 mat2 turn;
 return textureLod(uReefMasks,reefUV(p,turn),0.).rg;
}
vec4 isleAt(vec2 p,vec2 dx,vec2 dy,float size,bool fine){
 mat2 turn;
 vec3 uv=reefUV(p,turn);
 if(max(abs(uv.x-.5),abs(uv.y-.5))>.49)return vec4(-12.,0.,0.,0.);
 vec4 h=textureGrad(uMassifs,uv,turn*dx/${reefGrid.metres}.,turn*dy/${reefGrid.metres}.);
 h.yz=h.yz*turn;
 return h;
}
`;
