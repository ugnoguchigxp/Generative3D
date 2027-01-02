import { MeshStandardMaterial } from "three";

// Fixed to the object, so the same islands of worn lacquer remain visible as
// the camera walks around the image. The patches range from hand to leaf size.
const grain = /* glsl */ `
varying vec3 carving;
float speck(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float stain(vec3 p){
 vec3 a=floor(p), t=fract(p);
 t=t*t*(3.-2.*t);
 vec3 x=vec3(1,0,0), y=x.zxy, z=x.yzx;
 return mix(
   mix(mix(speck(a),speck(a+x),t.x),mix(speck(a+y),speck(a+x+y),t.x),t.y),
   mix(mix(speck(a+z),speck(a+x+z),t.x),mix(speck(a+y+z),speck(a+x+y+z),t.x),t.y),t.z);
}
`;

export function gilding(m: MeshStandardMaterial) {
	const fabric = m.name === "Aged gold leaf",
		rim = m.name === "Robe border";
	if (!fabric && m.name !== "Burnished gilt" && !rim) return;
	m.customProgramCacheKey = () => (fabric ? "worn" : rim ? "border" : "bright");
	m.onBeforeCompile = (s) => {
		s.vertexShader =
			"varying vec3 carving;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
 #include <begin_vertex>
 carving=mat3(modelMatrix)*position;
 `,
			);
		s.fragmentShader =
			grain +
			s.fragmentShader
				.replace(
					"#include <color_fragment>",
					`
 #include <color_fragment>
 float closeUp=1.-smoothstep(.001,.006,length(fwidth(carving)));
 float fleck=stain(carving*121.);
 float leaf=.33*stain(carving*3.5)+.24*stain(carving*10.)+.16*stain(carving*38.)+.11*fleck+.16*mix(.5,stain(carving*376.),closeUp);
 float wear=${fabric ? "1.-.82*smoothstep(.509,.815,leaf)" : rim ? ".47-.44*smoothstep(.34,.72,leaf)" : ".43-.41*smoothstep(.24,.393,leaf)"};
 vec3 metal=mix(vec3(.586,.309,.089),vec3(.673,.437,.143),fleck);
 vec3 lacquer=mix(vec3(.024,.017,.012),vec3(.171,.126,.071),leaf);
 diffuseColor.rgb=mix(metal,lacquer,wear)*(.91+.17*fleck+.23*(leaf-.5));
 `,
				)
				.replace(
					"#include <roughnessmap_fragment>",
					`
 #include <roughnessmap_fragment>
 roughnessFactor=.438+.071*wear+.157*fleck;
 `,
				)
				.replace(
					"#include <metalnessmap_fragment>",
					`
 #include <metalnessmap_fragment>
 metalnessFactor=.59-.37*wear;
 `,
				)
				.replace(
					"#include <opaque_fragment>",
					`
 // Broad paper screens on either side, dark floor and gold canopy above.
 vec3 reflection=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float key=pow(max(0.,dot(reflection,normalize(vec3(-.9,.32,.55)))),8.);
 float fill=pow(max(0.,dot(reflection,normalize(vec3(.84,.36,-.25)))),12.);
 float upper=smoothstep(.25,1.,reflection.y);
 outgoingLight+=(.037+.287*key+.237*fill+.083*upper)*diffuseColor.rgb*(.64+.42*leaf);
 outgoingLight+=vec3(.176,.126,.058)*(.58*key+.34*fill+.088*upper)*(.69+.56*fleck);
 #include <opaque_fragment>
 `,
				);
	};
}
