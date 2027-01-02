import type { WebGLRenderer } from "three";
import { daylight as litBy } from "../../parts/daylight/three";
import { sunDirection } from "./finish";

/** The afternoon after the rain: the sun low over the street, and its puddles. */
export const daylight = (renderer: WebGLRenderer) =>
	litBy(renderer, { sun: sunDirection });
