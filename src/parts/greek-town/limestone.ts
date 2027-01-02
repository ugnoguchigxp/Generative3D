import { ascent, hillside, inPrecinct } from "../../algorithms/greek-town";
import { randomOf } from "../../algorithms/random";
import { scatter } from "../rocks/scatter";
import { placed, type Rock } from "../rocks/surface";
import { rockGlsl } from "../rocks/glsl";

export function outcrops() {
	const random = randomOf(3166);
	const rocks: Rock[] = [];
	const { axis, width, west, east, north, end } = ascent;
	function bed(
		x: number,
		z: number,
		across: number,
		pattern: "single" | "outcrop" | "heap" | "pebbles",
	) {
		for (const stone of scatter({
			at: [x, z],
			across,
			kind: "limestone",
			pattern,
			ground: hillside,
			random,
		})) {
			const points = placed(stone).points;
			if (
				points.some(
					(p) =>
						inPrecinct(p[0], p[2], 0.85) ||
						p[2] > ascent.start ||
						(p[2] > end - 1 && Math.abs(p[0] - axis) < width / 2 + 0.46) ||
						(p[2] < end + 0.6 &&
							p[2] > north - 0.6 &&
							p[0] > west - 0.6 &&
							p[0] < east + 0.6),
				)
			)
				continue;
			rocks.push(stone);
		}
	}
	for (const side of [-1, 1]) {
		for (let i = 0; i < 32; i++) {
			const a = 6 + random() * 44;
			bed(
				axis + side * a,
				-32 - random() * 78,
				4 + random() * 12,
				i % 4 === 0 ? "heap" : "outcrop",
			);
		}
		for (let i = 0; i < 92; i++) {
			const a = 3.6 + random() ** 2 * 16;
			bed(
				axis + side * a,
				ascent.start - 1 - random() * (ascent.start - end - 1),
				0.42 + random() ** 2 * 3.7,
				i % 6 === 1 ? "pebbles" : "single",
			);
		}
	}
	return rocks;
}

export const rockVertex = `
attribute vec4 aRock;
attribute float aRound;
varying vec4 vStone;
varying vec3 vFace, vPoint;
varying float vRound;
`;
export const rockFragment = `
varying vec4 vStone;
varying vec3 vFace, vPoint;
varying float vRound;
${rockGlsl("limestone")}
`;
export const stoneSurface = `
vec3 dp=dFdx(vPoint), dq=dFdy(vPoint);
vec3 faceNormal = normalize(cross(dp,dq));
vec3 aligned = normalize(mix(faceNormal,normalize(vFace),mix(0.22,1.,vRound)));
Rock mineral = rockAt(vPoint,aligned,vStone.x,vStone.z,vStone.w,max(length(dp),length(dq)));
diffuseColor.rgb *= sRGBTransferEOTF(vec4(mineral.colour * vec3(1.27,1.23,1.19) * vStone.y,1.)).rgb * mineral.open;
`;
