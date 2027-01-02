import { MeshLambertMaterial } from "three";
import { groundNoise } from "../../parts/climate/glsl";
import { masonryGlsl } from "../../parts/masonry/glsl";

export const skins = {
	plaster: 0,
	wood: 1,
	dyed: 2,
	brass: 3,
	light: 4,
	stone: 5,
	paper: 6,
	brick: 7,
} as const;
const varying = /*glsl*/ `
 varying vec3 stone;
 varying vec3 piece;
 varying vec2 panel;
 varying vec3 shadeFrom;
 flat varying vec2 finishId;
`;
/** Coordinates follow the grain of each beam and the folds of the cloth, in metres. */
export function finish() {
	const mat = new MeshLambertMaterial();
	mat.onBeforeCompile = (shader) => {
		shader.vertexShader =
			varying +
			"attribute vec2 aFinish;attribute vec3 aLight;\n" +
			shader.vertexShader.replace(
				"#include <project_vertex>",
				`
   vec4 localStone=instanceMatrix*vec4(transformed,1.);
   vec3 sizes=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   piece=position*sizes;
   vec3 p=abs(normal);
   vec2 face=p.y>.6?piece.xz:p.x>.6?piece.zy:piece.xy;
   panel=(p.y>.6?sizes.x<sizes.z:(p.x>.6?sizes.z:sizes.x)<sizes.y)?face.yx:face;
   stone=(modelMatrix*localStone).xyz;
   finishId=aFinish;
   shadeFrom=aLight-stone;
   #include <project_vertex>
  `,
			);
		shader.fragmentShader =
			varying +
			`
  float hash(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  ` +
			groundNoise +
			masonryGlsl +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`
   #include <color_fragment>
   // Do not let the underside of the site hide the town from the reflected camera.
   if(cameraPosition.y<0. && stone.y<0.)discard;
   int skin=int(finishId.x+.5);
   vec2 q=panel+finishId.y;
   vec2 wall=vec2(stone.x+stone.z,stone.y);
   vec2 p=wall+stone.z*vec2(-.28,.09);
   float grain=noise2(p*129.);
   float px=max(length(dFdx(panel)),length(dFdy(panel)));
   float clear=1.-smoothstep(.004,.035,px);
   float shade=fbm2(p*1.85);
   float patina=fbm2(wall*vec2(4.,.53));
   vec3 paint=diffuseColor.rgb;
   if(skin==${skins.wood}){
    q.y+=.012*noise2(q*vec2(2.6,7.9))+.012*noise2(q*4.);
    float cut=noise2(q*vec2(1.5,31.));
    float thread=noise2(q*vec2(3.,179.));
    paint*=.47+.47*cut+.31*shade+.36*(thread-.4)*clear+.24*noise2(q*vec2(5.,86.));
    paint+=vec3(.03,.021,.011)*smoothstep(.65,.9,cut+grain*.15);
   }else if(skin==${skins.dyed}){
    vec2 tile=piece.xy*8.;
    float d=length(fract(tile)-.5);
    float motif=abs(d-.29);
    float stitch=1.-smoothstep(.02,.055,min(motif,abs(d-.105)));
    float fold=.83+.19*cos(49.*piece.x+sin(piece.y*7.));
    float border=1.-smoothstep(.0,.018,abs(abs(piece.y)-.45));
    paint=mix(paint,vec3(.74,.5,.215),clamp(.61*stitch+.77*border,0.,1.)*clear)*fold*(.81+.37*grain);
   }else if(skin==${skins.light}){
    totalEmissiveRadiance+=vec3(2.4,1.08,.26)*(.78+.22*cos(piece.y*176.));
   }else if(skin==${skins.brass}){
    float glint=pow(abs(dot(normalize(cross(dFdx(stone),dFdy(stone))),normalize(cameraPosition-stone))),7.);
    paint*=.77+.47*grain;
    totalEmissiveRadiance+=paint*(.19+.37*glint);
   }else if(skin==${skins.stone} || skin==${skins.brick}){
    bool brick=skin==${skins.brick};
    Masonry laid=aged(ashlar(wall,brick?vec2(.255,.085):vec2(.76,.34),brick?.009:.012,px),wall,1.,px);
    paint*=pow(laid.colour/.47,vec3(1.52))*(1.-.55*laid.joint);
    if(brick)paint=mix(paint,vec3(.28,.226,.17),laid.joint*.73);
   }else if(skin==${skins.paper}){
    paint*=.87+.22*grain-.22*clear*smoothstep(.66,.83,noise2(vec2(piece.y*440.,finishId.y)));
   }else{
    float dull=smoothstep(.59,.84,patina+shade*.15);
    paint*=.48+shade*.57+noise2(p*17.)*.31+.16*grain;
    paint*=1.-.26*dull;
    paint*=1.-.17*smoothstep(.6,.83,noise2(wall*vec2(13.,.66))+.21*shade);
   }
   paint*=.62+.38*smoothstep(-.06,.77,stone.y+.42*(shade-.45));
   float w=1./(.28+dot(shadeFrom,shadeFrom));
   totalEmissiveRadiance+=w*(vec3(.38,.149,.039)*paint+vec3(.046,.015,.002));
   diffuseColor.rgb=paint;
  `,
			);
	};
	return mat;
}
