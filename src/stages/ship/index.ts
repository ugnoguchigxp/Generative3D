import {
	DoubleSide,
	Float32BufferAttribute,
	Mesh,
	PlaneGeometry,
	Shape,
	ShapeGeometry,
	Path,
	ShaderMaterial,
	Vector3,
} from "three";
import { floorOf, sideAt } from "../../algorithms/boat/hull";
import { boats, ribAt, skinAt } from "../../algorithms/boat";
import { shaped, type Piece } from "../../algorithms/boat/shaped";
import { albedoOf } from "../../parts/household/kinds";
import { calm } from "../../parts/post";
import { made, mounted } from "../../parts/ship/three";
import { createOpenWater } from "../../parts/waters/open";
import type { MakeStage } from "../../player/drawn";
import { boat } from "../../things/boat";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { groundOf, shipFor, stageFor, type ShipStage } from "./plan";
import { trail } from "./effects";
import { shores } from "./shore";

/** Use the existing prop including its rims, thwarts, oars and rowlocks, unscaled. */
function rowing(): Piece[] {
	return boat({ kind: "rowing" }, 7).parts.map(({ name, shape, stuff }) => {
		const tint = albedoOf(stuff);
		return {
			id: name,
			at: [0, 0, 0],
			surface: {
				position: Array.from(shape.position),
				normal: Array.from(shape.normal),
				index: Array.from(shape.index),
				tint: Array.from(shape.position, (_, i) => tint[i % 3]!),
			},
		};
	});
}

/** The waterline encloses an open hull whose floor is below the lake. */
function rowingWater() {
	const outer = new Shape();
	outer.moveTo(-10000, -10000);
	outer.lineTo(-10000, 10000);
	outer.lineTo(10000, 10000);
	outer.lineTo(10000, -10000);
	const hole = new Path(),
		own = boats.rowing;
	// (The water goes up and down: where it is highest it still has to leave all of the floor free.)
	const lies = own.draught + 0.02;
	// It goes on to where the keel comes up out of the water: short of that the floor lies under it.
	let [aft, bow] = [0.5, 1];
	for (let step = 0; step < 20; step++) {
		const mid = (aft + bow) / 2;
		if (ribAt(own, mid).keel < lies) aft = mid;
		else bow = mid;
	}
	const from = 0.009;
	for (const side of [-1, 1])
		for (let i = 0; i <= 32; i++) {
			const t = from + (aft - from) * (side < 0 ? i / 32 : 1 - i / 32);
			let low = 0,
				high = 1;
			for (let step = 0; step < 14; step++) {
				const mid = (low + high) / 2;
				if (skinAt(own, t, mid).high < lies) low = mid;
				else high = mid;
			}
			const [x, , z] = sideAt(own, t, side * high);
			if (i === 0 && side < 0) hole.moveTo(x, -z);
			else hole.lineTo(x, -z);
		}
	outer.holes.push(hole);
	const all = new ShapeGeometry(outer);
	// What is seen between the opening and the planks is water too: a sheet of it under the boat, lower than its floor.
	const under = own.draught - floorOf(own) + 0.075;
	const [half, count] = [2.4, all.getAttribute("position").count];
	const add = (name: string, more: number[]) => {
		const old = all.getAttribute(name);
		all.setAttribute(
			name,
			new Float32BufferAttribute([...old.array, ...more], old.itemSize),
		);
	};
	const corners = [
		[-half, -half],
		[half, -half],
		[half, half],
		[-half, half],
	] as const;
	add(
		"position",
		corners.flatMap(([x, y]) => [x, y, -under]),
	);
	add(
		"normal",
		corners.flatMap(() => [0, 0, 1]),
	);
	add("uv", corners.flat());
	all.setIndex([
		...all.getIndex()!.array,
		...[0, 1, 2, 0, 2, 3].map((k) => count + k),
	]);
	return all;
}

export const makeShip =
	(name: ShipStage): MakeStage =>
	(renderer, asked) => {
		const { plan, moving, ashore, housed } = shipFor(asked.values);
		const seats = name === "boat-seat",
			bridge = name === "ship-bridge";
		const floor = groundOf(name, asked.values);
		const stage = stageFor(name, asked.values);
		const draught = seats ? boats.rowing.draught : plan.asked.draught;
		const aim = stage.shots.wide.to;
		// The bridge stage uses local coordinates, including its acting marks and chart table.
		const island = plan.flight?.island ?? 0;
		const origin = bridge ? island : 0;
		return openStage(
			renderer,
			asked,
			{ cast: true, lines: true, shaded: true },
			{
				own: {
					sunset: 24,
					moon: 0.48,
					night: { sky: 2.2, moon: 2.3 },
					least: [0.83, 0.94],
				},
				finish: calm,
				middle: new Vector3(...aim),
				clear: 5.7,
				far: 9500,
				grass: 0,
				surroundings: { name, beyond: 1.25, floor: [0.55, 0.47, 0.36] },
				shots: Object.values(stage.shots),
				sorts: [],
				land({ scene, shared, sky }) {
					const material = new ShaderMaterial({
						uniforms: {
							...shared,
							uBridge: {
								value: [
									plan.bridge.half,
									plan.bridge.floor - draught,
									(plan.bridge.front + plan.bridge.back) / 2,
								],
							},
							uBridgeX: { value: island - origin },
							uCabin: { value: seats ? 0 : 1 },
							uTimber: {
								value:
									plan.rig === "oil" || plan.rig === "nets" || plan.flight
										? 0
										: 1,
							},
							uSailing: { value: !seats && plan.sails ? 1 : 0 },
							uMainDeck: { value: plan.asked.freeboard },
							uGallery: {
								value: !seats && plan.wheel ? plan.bridge.floor - draught : 0,
							},
						},
						vertexColors: true,
						side: DoubleSide,
						vertexShader: `
    varying vec3 vAt,vN,vTint;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      vAt=p.xyz;vN=mat3(modelMatrix)*normal;vTint=color;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
						fragmentShader: `
    ${lighting}
    uniform vec3 uBridge;
    uniform float uBridgeX,uCabin,uTimber,uMainDeck,uGallery,uSailing;
    varying vec3 vAt,vN,vTint;
    void main(){
      vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
      vec3 eye=cameraPosition-vAt;
      vec3 view=normalize(eye);
      float shadow=shadowAt(vAt,n);
      vec3 light=litWith(n,shadow);
      // Cool bounce off the sea makes the shaded side of the hull readable.
      float seaFill=(1.-abs(n.y))*(1.-uNight)*uCabin;
      light+=vec3(.29,.318,.331)*seaFill*(1.-.68*sunFacing(n))*(1.-.38*shadow);
      if(uCabin>0.&&uGallery==0.)light+=vec3(.211,.183,.153)*max(0.,dot(n,normalize(vec3(.87,.15,.42))))*(1.-uNight)*(1.-.65*shadow);
      if(uGallery>0.){
        // Side light on the painted fascia and a softer warm bounce under the timber canopy.
        float under=smoothstep(uMainDeck-.1,uMainDeck+.2,vAt.y)*(1.-smoothstep(uGallery-.26,uGallery,vAt.y));
        float rim=max(dot(n,normalize(vec3(.93,.08,.32))),0.);
        float fill=.425*rim*(1.-.37*shadow)+.236*under*(.46+.54*shadow);
        light+=vec3(1.,.876,.724)*fill*(1.-uNight);
      }
      vec3 offset=abs(vAt-vec3(uBridgeX,uBridge.y+1.28,uBridge.z));
      float room=(1.-smoothstep(.91,1.08,max(offset.x/uBridge.x,max(offset.y/1.45,offset.z/2.74))))*uCabin;
      light+=room*vec3(.26,.231,.177)*(.85+.45*uNight);
      vec3 tint=pow(max(vTint,vec3(0.)),vec3(.45455));
      float near=1.-smoothstep(9.,65.,length(eye));
      tint*=1.+near*(hash(floor(vAt*87.))-.5)*.052;
      if(uSailing>.5){
        // Sunlight diffuses through the sailcloth, including the downward-facing foot.
        if(vAt.y>uMainDeck+1. && vTint.r>.49 && vTint.b>.24 && vTint.g>vTint.r*.77){
          float threads=noise2(vec2(dot(vAt.xz,vec2(.83,-.57)),vAt.y)*13.);
          float mottling=noise2(vAt.zy*1.76);
          light=mix(light,vec3(.91,.86,.79)*(1.-.23*shadow),.53*(1.-uNight));
          tint*=1.+.105*(threads-.5)+.073*(mottling-.5);
        }
        if(vTint.r>vTint.g*1.54 && vTint.r<.46 && abs(n.y)<.85){
          vec2 along=vec2(dot(vAt.xz,abs(n.zx)),vAt.y);
          float grain=noise2(along*vec2(2.8,37.));
          float plank=hash(vec3(floor(along*vec2(.29,4.7)),.17));
          tint*=1.+(grain-.5)*.268+(plank-.5)*.128;
        }
      }
      if(near>.001 && uCabin>.5){
        vec2 deck=vAt.xz;
        if(uGallery>0. && vTint.r>vTint.g*1.69 && vTint.g>vTint.b*1.55 && vTint.r<.48 && abs(n.y)<.32){
          vec2 uv=vec2(dot(vAt.xz,abs(n.zx)),vAt.y);
          float grain=noise2(uv*vec2(2.1,111.));
          tint*=1.+(grain-.5)*.16;
        }
        if(n.y>.94 && abs(vAt.y-uMainDeck)<.036) {
          if(uTimber>.5){
            float course=floor(deck.x/.165);
            float along=deck.y/4.3+fract(.381966*course);
            float plank=hash(vec3(course,floor(along),.35));
            float grain=noise2(deck*vec2(147.,2.6));
            float joint=1.-smoothstep(.00045,.00235,abs(fract(along+.5)-.5));
            tint*=1.+near*((plank-.5)*.19+(grain-.5)*.075-.38*joint);
          }else{
            vec2 plate=deck/vec2(2.1,4.2);
            float seam=1.-smoothstep(.001,.003,abs(fract(plate.y+.5)-.5));
            tint*=1.+near*((hash(vec3(floor(plate),1.))-.5)*.102-.19*seam);
          }
        }
        tint*=1.+near*(noise2((vAt.xz+vAt.y)*4.)-.5)*.036;
      }
      float window=1.-smoothstep(.006,.02,length(vTint-vec3(.051,.13,.17)));
      float pane=1.-smoothstep(.008,.023,length(vTint-vec3(.09,.251,.296)));
      vec3 lit=tint*light;
      if(window+pane>.01){
        float grazing=pow(1.-max(0.,dot(n,view)),3.);
        vec3 reflection=reflect(-view,n);
        vec3 sky=skyAt(vec3(reflection.x,abs(reflection.y),reflection.z));
        lit=mix(lit,sky*vec3(.58,.84,.97),(.19+.39*grazing)*(window+pane));
        float roomLight=hash(vec3(floor(vAt.z/3.2),floor(vAt.y/2.85),floor(vAt.x/3.2)));
        lit+=window*uNight*vec3(.76,.48,.235)*smoothstep(.11,.65,roomLight);
      }
      float polished=1.-smoothstep(.01,.08,length(vTint-vec3(.58,.335,.115)));
      lit+=vec3(.44,.34,.21)*polished*(.14+pow(max(dot(n,normalize(view+vec3(.28,.96,-.12))),0.),18.));
      vec3 seen=weathered(lit,n,view,light,.0);
      gl_FragColor=vec4(fogged(seen,length(eye),view),1.);
    }`,
					});
					const hull = made(
						seats ? rowing() : shaped(plan, housed),
						material,
						draught,
					);
					const gear = mounted(
						renderer,
						material,
						seats ? [] : plan.fittings,
						draught,
					);
					const meshes = [...hull.meshes, ...gear.meshes];
					if (origin) for (const mesh of meshes) mesh.position.x -= origin;
					const roof = hull.meshes.find((it) => it.name === "roof");
					const gallery = plan.wheel
						? hull.meshes.find((it) => it.name === "upper")
						: undefined;
					const sea = createOpenWater(renderer, shared, sky.picture, false);
					const face = (
						seats ? rowingWater() : new PlaneGeometry(20000, 20000)
					).rotateX(-Math.PI / 2);
					face.setAttribute(
						"aDepth",
						new Float32BufferAttribute(
							new Float32Array(face.getAttribute("position").count).fill(54),
							1,
						),
					);
					face.setAttribute(
						"aSea",
						new Float32BufferAttribute(
							new Float32Array(face.getAttribute("position").count).fill(1),
							1,
						),
					);
					const water = new Mesh(face, sea.materials.sea);
					const spray = moving && !seats ? trail(plan, shared) : undefined;
					scene.add(...meshes, water);
					if (spray) {
						spray.points.position.x -= origin;
						scene.add(spray.points);
					}
					const shore = ashore && !seats ? shores(shared) : undefined;
					if (shore) scene.add(shore.land);
					return {
						groundAt: () => floor,
						waterAt: () => 0,
						casts: [],
						moving: meshes,
						trees: () => ({ list: [], sorts: [], sheds: false }),
						light(_, second) {
							if (moving) hull.rotate(second * 0.91);
							spray?.update(second, renderer.domElement.height);
							if (moving) shore?.goes(second * 4);
						},
						water({ eye, day, second, camera }) {
							// At long focal lengths, preserve millimetre-scale separation of overlaid trim.
							const distance =
								Math.hypot(eye[0], eye[2]) - plan.bounds.long * 0.58;
							const near = seats
								? 0.1
								: Math.max(0.1, Math.min(8, distance * 0.057));
							if (camera.near !== near) {
								camera.near = near;
								camera.updateProjectionMatrix();
							}
							if (bridge && roof)
								roof.visible = eye[1] < floor + plan.bridge.high;
							if (!bridge && gallery)
								gallery.visible = !(
									eye[1] > plan.bridge.floor - draught - 0.23 &&
									Math.abs(eye[0]) < plan.asked.wide * 0.5 &&
									Math.abs(eye[2] - plan.deck.front) < 6
								);
							const t = second + plan.seed * 0.3;
							water.rotation.z = Math.sin(t * 0.77) * (seats ? 0.022 : 0.009);
							water.rotation.x = Math.sin(t * 0.62) * (seats ? 0.009 : 0.0009);
							water.position.y = (seats ? 0.017 : 0.067) * Math.sin(t * 1.1);
							sea.update([0, moving ? second * 4 : 0], eye, second, day, {
								sea: Math.abs(eye[1]),
								river: Infinity,
							});
						},
						dispose() {
							scene.remove(water, ...meshes);
							if (spray) {
								scene.remove(spray.points);
								spray.dispose();
							}
							if (shore) {
								scene.remove(shore.land);
								shore.dispose();
							}
							hull.dispose();
							gear.dispose();
							material.dispose();
							face.dispose();
							sea.dispose();
						},
					};
				},
			},
		);
	};
