/** The same asphalt and concrete gutters on a through road and at a junction.
 * Needs surfaceGlsl. Call lookFrom before supplying lane centres and coverage of the markings. */
export const asphaltGlsl = /* glsl */ `
Surface asphaltAt(vec2 p, float laneCentre, float traffic, float white, float centre, vec3 paint) {
	float s = p.x;
	float u = p.y;
	float gloss = 0.0;
	// Stretches laid at different times: faded pale with age, or still dark.
	float age = smoothstep(0.25, 0.75, noise2(vec2(s / 380.0, 1.7)));
	vec3 binder = mix(vec3(0.21, 0.21, 0.22), vec3(0.3, 0.3, 0.3), age);
	mat2 rotB = mat2(0.45, 0.89, -0.89, 0.45);
	vec2 big = stones(aslant * p, 68.0, pixel);
	vec2 small = stones(rotB * (p + 0.37), 145.0, pixel);
	float ageTint = mix(0.75, 1.0, age);
	vec3 stoneAvg = vec3(0.47, 0.46, 0.445) * ageTint;
	vec3 stone = mix(vec3(0.34, 0.33, 0.32), vec3(0.6, 0.59, 0.57), big.x) * ageTint;
	vec3 grains = mix(binder, stone, big.y * 0.85);
	grains = mix(grains, mix(binder, stoneAvg * 0.9, 0.6), small.y * 0.5);
	// Mean stone colour stays strictly free of cellular grid hash so distant asphalt never moirés.
	vec3 even = mix(binder, stoneAvg, 0.38);
	float midGrain = (noise2(p * 11.0) - 0.5) * 0.09 * (1.0 - smoothstep(0.018, 0.055, pixel));
	vec3 colour = mix(even, grains, fine) * (0.9 + 0.1 * fbm2(p / 2.2) + 0.08 * (noise2(p * 3.1) - 0.5) * middling + midGrain);
	// Mended patches: newer, darker asphalt with sealed edges, here and there.
	vec2 lot = floor(vec2(s / 7.0, (u + 6.0) / 2.6));
	float patchy = step(0.88, hash(vec3(lot, 5.0)));
	vec2 within = vec2(fract(s / 7.0), fract((u + 6.0) / 2.6));
	float inPatch = patchy * band(within.x, 0.12, 0.82, ds / 7.0) * band(within.y, 0.15, 0.85, du / 2.6);
	colour = mix(colour, even * 0.7, inPatch * 0.9);
	// Cracks: wandering lines along the road and across it, most sealed with black tar.
	float warp = noise2(p * 0.9) * 1.6;
	float along = abs(fract(u * 0.37 + warp * 0.3) - 0.5);
	float acrossCrack = abs(fract(s / 13.0 + warp * 0.08) - 0.5) * 13.0;
	float crackLine = (1.0 - smoothstep(0.0, 0.012 + du, along / 0.37)) * step(0.55, noise2(vec2(s / 23.0, u)));
	crackLine = max(crackLine, (1.0 - smoothstep(0.0, 0.02 + ds, acrossCrack)) * step(0.7, hash(vec3(floor(s / 13.0), 3.0, 1.0))));
	float sealed = (1.0 - smoothstep(0.0, 0.035 + du, along / 0.37)) * step(0.55, noise2(vec2(s / 23.0, u + 9.0))) * step(0.45, age);
	colour = mix(colour, vec3(0.08, 0.08, 0.09), sealed * 0.85 * middling);
	colour = mix(colour, colour * 0.45, crackLine * fine * age);
	gloss += sealed * 0.4;
	// The tyres' tracks in each lane: darker and polished, the oil drips between them.
	float lane = abs(u);
	float tracks = traffic * band(abs(lane - laneCentre), 0.48, 1.02, du);
	float oil = traffic * band(abs(lane - laneCentre), 0.0, 0.22, du);
	colour *= 1.0 - 0.12 * tracks - 0.1 * oil * (0.6 + 0.4 * noise2(vec2(s * 0.8, u)));
	colour = mix(colour, even * 0.85, tracks * 0.3);
	gloss += tracks * 0.35;
	// Wear in the path of the wheels.
	float worn = 0.62 + 0.38 * noise2(vec2(s * 0.7, u * 3.0));
	worn *= 1.0 - 0.6 * tracks * white;
	float painted = max(white, centre) * worn * (1.0 - 0.45 * crackLine);
	colour = mix(colour, paint * (0.92 + 0.08 * big.y * fine), painted);
	// Glass beads in the paint and stone faces: now and then a glint of the sun.
	gloss += painted * 0.3;
	return Surface(colour, vec2(0.0), gloss, 1.0 + 0.4 * tracks, 1.0);
}
/** The gutters' concrete aprons, sand gathered against the kerb, joints every 2 m; on a pavement's side a grate every 20 m. */
Surface gutterAt(vec2 p, float edge, float grated) {
	float s = p.x;
	float u = p.y;
	vec3 colour = vec3(0.55, 0.54, 0.51) * (0.88 + 0.12 * fbm2(p * 2.0) + 0.06 * (noise2(p * 20.0) - 0.5) * fine);
	float gutterJoint = joints(s, 2.0, 0.006, ds);
	float gutterVis = 1.0 - smoothstep(0.16, 0.4, ds / 2.0);
	colour *= 1.0 - 0.25 * gutterJoint;
	float sand = smoothstep(edge + 0.12, edge + 0.3, abs(u));
	colour = mix(colour, vec3(0.5, 0.47, 0.41), sand * 0.45 * noise2(p * 3.0));
	float grate = grated * band(fract(s / 20.0) * 20.0, 0.0, 0.6, ds) * band(abs(u), (edge + 0.03), (edge + 0.27), du);
	float slots = joints(s, 0.04, 0.01, ds);
	colour = mix(colour, mix(vec3(0.22, 0.22, 0.23), vec3(0.04), slots), grate);
	return Surface(colour, vec2(-0.006 * groove(s, 2.0, 0.006, ds) * gutterVis, 0.0), grate * 0.3, 0.7, 0.3);
}
`;
