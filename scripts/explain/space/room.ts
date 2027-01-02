import * as T from "three";
import { roomAlbedo } from "../../../src/parts/rooms/kinds";
import { buildRoom } from "../../../src/rooms";
import { roomFor } from "../../../src/stages/rooms/plan";
import { isHall, roomPlan } from "../../../src/explain/core/templates/rooms";
import { hallItems } from "../../../src/explain/core/templates/hall-items";
import { check } from "../../../src/explain/core/protocol";
import { model } from "./models";
import { box, free, mesh, onFree, type Build, type Shot } from "./shapes";
import { tierBenches } from "../../../src/crowd/benches";

// Geometry comes from the same plan as the stage. Add joints to the smooth floor
// and soften the falloff at the edges without a second room mesh or texture.
function finish(
	material: T.MeshStandardMaterial,
	floor: boolean,
	wood: boolean,
) {
	material.onBeforeCompile = (shader) => {
		shader.uniforms.laid = { value: floor ? (wood ? 2 : 1) : 0 };
		shader.vertexShader =
			"varying vec3 site;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\n site=position;",
			);
		shader.fragmentShader =
			"varying vec3 site; uniform float laid;\n" +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
 float rim = min(1., max(0.,site.y*2.2));
 diffuseColor.rgb *= (0.78+0.22*rim)*(1.-0.14*smoothstep(2.7,5.,abs(site.x)))*(1.-0.12*smoothstep(3.,5.,abs(site.z)));
 if(laid>0.5){
  vec2 uv=site.xz*(laid>1.5?vec2(0.46,4.6):vec2(1.25,1.55));
  uv.x+=mod(floor(uv.y),2.)*0.5;
  float seed=fract(sin(dot(floor(uv),vec2(12.7,31.9)))*478.5);
  vec2 line=min(fract(uv),1.-fract(uv))/max(fwidth(uv),vec2(0.0001));
  float joint=min(line.x,line.y);
  float grain=sin(uv.y*49.+sin(uv.x*6.+seed)*1.7);
  diffuseColor.rgb*=(0.9+seed*0.18+(laid>1.5?grain*0.035:0.))*mix(0.66,1.,smoothstep(0.,0.75,joint));
 }`,
			);
	};
}
function room(body: T.Group, asked: Record<string, unknown>) {
	const { planned } = roomFor(asked);
	for (const piece of buildRoom(planned).pieces) {
		if (piece.role === "unseen") continue;
		const item = mesh(piece.shape);
		const m = item.material as T.MeshStandardMaterial;
		m.color.setRGB(...roomAlbedo(piece.stuff));
		const glass = piece.role === "clear" || piece.stuff.startsWith("lit-");
		if (glass) {
			m.emissive.set(piece.role === "clear" ? 0xaacde7 : 0xffe5b3);
			m.emissiveIntensity = 0.78;
		} else {
			item.receiveShadow = true;
			item.castShadow =
				piece.name.startsWith("pillar") || piece.name.startsWith("lamp");
			finish(m, piece.role === "floor", piece.stuff === "oak-floor");
		}
		body.add(item);
	}
}
function shot(
	item: keyof typeof hallItems,
	x: number,
	z: number,
	view: string,
): Shot {
	if (item === "fieldmotor" || item === "wardrows")
		return roomShot(item, x, z, view);
	if (item === "tierseats") {
		if (view === "close")
			return {
				inside: true,
				eye: [x - 1.4, 1.72, z + 4.4],
				to: [x + 0.9, 0.9, z - 0.8],
				frame: [4.4, 2.65],
			};
		if (view === "side")
			return {
				inside: true,
				eye: [-4.7, 2.6, z + 1.9],
				to: [x, 0.9, z - 0.65],
				frame: [7.55, 4.55],
			};
		return {
			inside: true,
			eye: [0.65, 2.7, 4.65],
			to: [x - 0.2, 1.02, z - 0.85],
			frame: [9.6, 5.8],
		};
	}
	if (item === "wreathscale") {
		if (view === "close")
			return {
				inside: true,
				eye: [x, 1.13, z + 2.75],
				to: [x, 0.7, z],
				frame: [2.7, 1.72],
			};
		if (view === "side")
			return {
				inside: true,
				eye: [-1.9, 1.47, 3.1],
				to: [x, 0.84, z],
				frame: [4.4, 2.68],
			};
		return {
			inside: true,
			eye: [0.55, 1.46, 4.18],
			to: [0.63, 1.14, 0],
			frame: [5.6, 3.25],
		};
	}
	if (view === "close")
		return {
			inside: true,
			eye: [x + 0.09, 1.36, z + 2.5],
			to: [x + 1.38, 0.77, z + 1.72],
			frame: [1.68, 1.06],
		};
	if (view === "side")
		return {
			inside: true,
			eye: [4.85, 2.65, 3.53],
			to: [-1.36, 0.8, 0.2],
			frame: [9.6, 5.7],
		};
	return {
		inside: true,
		eye: [x, 2.38, 4.73],
		to: [x, 1.08, -0.94],
		frame: [9.8, 5.5],
	};
}

function roomShot(
	item: "fieldmotor" | "wardrows",
	x: number,
	z: number,
	view: string,
): Shot {
	if (item === "fieldmotor") {
		if (view === "close")
			return {
				inside: true,
				eye: [x + 0.28, 1.62, z + 1.6],
				to: [x, 1.02, z],
				frame: [1.45, 1.03],
			};
		if (view === "side")
			return {
				inside: true,
				eye: [x + 2.2, 1.6, z + 0.35],
				to: [x, 0.77, z],
				frame: [2.8, 1.9],
			};
		return {
			inside: true,
			eye: [3.13, 2.16, 2.16],
			to: [0.05, 0.86, -0.1],
			frame: [5.65, 3.2],
		};
	}
	if (view === "close")
		return {
			inside: true,
			eye: [x + 0.1, 1.75, z + 0.2],
			to: [x, 0.55, z - 3],
			frame: [3.45, 2.0],
		};
	if (view === "side")
		return {
			inside: true,
			eye: [-4.95, 2.85, -3.78],
			to: [0.95, 0.8, 0.65],
			frame: [8.95, 5.7],
		};
	return {
		inside: true,
		eye: [5.05, 2.65, 0.45],
		to: [-1.55, 0.58, 0],
		frame: [9.5, 5.75],
	};
}

function courtyardShot(item: T.Group, view: string): Shot {
	const tuple = (p: [number, number, number]) =>
		item.localToWorld(new T.Vector3(...p)).toArray();
	if (view === "close")
		return {
			inside: true,
			eye: tuple([2, 2.7, 11]),
			to: tuple([-3.2, 3, -7]),
			frame: [21, 13],
		};
	if (view === "side")
		return {
			inside: true,
			eye: tuple([-12, 8, 17]),
			to: tuple([3, 2.25, 2]),
			frame: [26, 16],
		};
	return { eye: tuple([22, 27, 41]), to: tuple([-4, 2, 4]), frame: [56, 40] };
}

export const build: Build = async (nodes, s, signal) => {
	check(isHall(s.template));
	const layout = roomPlan(s.template);
	const [x, z] = layout.position;
	check(nodes[1]?.key === layout.item && x !== undefined && z !== undefined);
	const body = new T.Group();
	try {
		const item = await model(hallItems[layout.item].asset, signal);
		item.position.set(x, 0, z);
		item.rotation.y = layout.yaw;
		if (layout.item === "tierseats") {
			const benches = tierBenches();
			item.add(benches);
			onFree(item, () => benches.dispose());
		}
		item.traverse((o) => {
			if (layout.item === "wardrows" && /^mark-\d+$/.test(o.name))
				o.visible = false;
			if (o instanceof T.Mesh) {
				o.castShadow = true;
				o.receiveShadow = true;
			}
		});
		body.add(item);
		const outside = layout.root === "courtyard";
		if (outside)
			box(body, [0, -0.12, -33], [155, 0.22, 180], 0xb9a182).receiveShadow =
				true;
		else room(body, layout.room);
		return {
			body,
			shadows: true,
			...(outside && { background: 0xd6eaf5 }),
			shot: (view) =>
				outside ? courtyardShot(item, view) : shot(layout.item, x, z, view),
		};
	} catch (error) {
		free(body);
		throw error;
	}
};
