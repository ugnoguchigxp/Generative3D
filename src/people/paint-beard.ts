/**
 * The beard on the skin, for the shader of ./paint.ts: places in millimetres on the standing body, each
 * kind of beard a choice of them. Edges are ends of hair, uneven in length, and not cut.
 */
export const beardGlsl = /* glsl */ `
/** Points of uneven length and lean along an edge; s is counted in hairs. */
float barbs(float s, float of) {
	s += .35 * sin(s * 1.7 + of); float i = floor(s), f = fract(s), lean = .25 + .5 * die(vec3(i, of, 1.));
	return (.15 + .85 * die(vec3(i, of, 2.))) * (f < lean ? f / lean : (1. - f) / (1. - lean));
}
/** Short strokes, side by side in x and one after the other in y; soft is a dot of the screen in x. */
float hairs(vec2 at, float of, float half_, float soft) {
	float i = floor(at.x), y = at.y + 7. * die(vec3(i, of, 5.)), j = floor(y);
	float f = fract(y) / (.35 + .6 * die(vec3(j, i, of + 2.))), g = abs(fract(at.x) - .5 - .5 * (die(vec3(i, j, of)) - .5));
	return step(.42, die(vec3(i, j, of + 4.))) * step(f, 1.) * (1. - smoothstep(-soft, soft, g - half_ * (1. - abs(2. * f - 1.))));
}
/** p on the standing body, m on the drawing of the face; jawed_ is how high over the edge of the jaw. */
vec3 bearded(vec3 c, vec3 p, vec2 m, float jawed_, float part, float upper_, float lower_, float gape) {
	float ax = abs(p.x), of = step(0., p.x) * 9.; vec2 q = vec2(ax, p.y);
	float clear_ = step(vZone.x, -.12);
	float along_ = abs(m.x) / lipWidth();
	// A moustache falls away to its tips; what is on the chin is round and narrows to the lip.
	// Where the moustache comes down to it, the chin's part is as broad as that.
	float over = smoothstep(-.6, .6, 1550.6 - .0115 * ax * ax - 1.6 * smoothstep(5., 0., ax) + 1.8 * barbs(ax * .55, of) - p.y) * smoothstep(-.6, .6, p.y - 1536. - .016 * max(0., ax - 14.) * max(0., ax - 14.)) * smoothstep(33., 32., ax);
	float met = min(beardA.x, beardA.z);
	float soul = smoothstep(-.6, .6, 4.2 + 5. * met - .1 * max(0., 1524. - p.y) + 1.6 * barbs(p.y * .4, of) - ax) * step(1507., p.y) * step(p.y, 1526.);
	float chin = (1. - smoothstep(.96, 1., length((q - vec2(0., 1494.)) / vec2(18. + 9. * met, 16. + 3. * met + 3. * barbs(ax * .5, of))))) * smoothstep(mix(119., 108., met), mix(121., 111., met), p.z);
	float beside = smoothstep(-.6, .6, 3.6 - abs(ax - 31. + .012 * (p.y - 1516.) * (p.y - 1516.))) * step(1494., p.y) * step(p.y, 1541.);
	float along = 1514. + .0105 * max(0., ax - 24.) * max(0., ax - 24.) + .42 * max(0., ax - 50.);
	float below = smoothstep(-1., 1., p.y - along + mix(36., 10., smoothstep(12., 48., ax)));
	/** Whether it goes all round. */
	float whole = step(.5, min(beardA.x, min(beardA.z, beardA.w))) * (1. - beardB.z);
	// Along the edge of the jaw up to before the ear; alone it goes on into the hair.
	float thin = step(beardB.x, -.5);
	// A moustache comes down from the nose over the upper lip and goes with it, to tips that hang beside the mouth. (With
	// skin between it and the lip it would be a second mouth.)
	float lies = (1. - whole) * (1. - thin) * (1. - beardB.z), reach = along_ / 1.24, tuft = 0., laid = 0.;
	if (beardA.x > .5) {
		float fine_ = .5 * barbs(ax * 1.15, of) + .5 * barbs(ax * .62, of + 1.), up = 16.8 - 1.2 * smoothstep(.0, .3, reach) - 12.5 * smoothstep(.42, 1.04, reach);
		float low = .25 * lipped.y - 4.4 * smoothstep(.62, 1.04, reach) + .9 * barbs(ax * .7, of + 6.);
		tuft = clamp((part - low) / max(up - low, 1.), 0., 1.);
		laid = smoothstep(-.35, .35, up - 1.5 * fine_ - part) * smoothstep(-.35, .35, part - low) * smoothstep(1.01, .97, reach);
		over = mix(over, laid, lies);
	}
	float jaw = smoothstep(.8, -.8, jawed_ - mix(16. - 7.5 * thin, 12. - 5. * thin, smoothstep(16., 56., ax)) - 2.4 * barbs(ax * .5, of + 1.) - 60. * smoothstep(64., 57., p.z) * smoothstep(60., 64., ax) * step(beardB.x, .5) * (1. - whole)) * step(12. * (1. - thin), ax) * step(-14., jawed_) * smoothstep(39., 41., p.z) * step(p.y, 1597.);
	float cheek = smoothstep(1., -1., p.y - 1534. - .062 * max(0., ax - 47.) * max(0., ax - 47.) - .55 * max(0., 40. - ax) - 3. * barbs(ax * .32, of)) * step(26., ax) * smoothstep(46., 48., p.z) * below;
	float round_ = step(ax, 38.) * step(1498., p.y) * step(p.y, 1541.);
	float under_ = below * step(p.y, 1500.) * smoothstep(44., 46., p.z);
	// Whiskers leave the chin and all round the mouth shaved.
	float sides = mix(1., smoothstep(-.6, .6, ax - 41. - .1 * max(0., p.y - 1520.) + 2.4 * barbs(p.y * .4, of)), step(beardA.z, -.5));
	jaw *= sides; cheek *= sides; round_ *= sides; under_ *= sides;
	// Whose beard goes all round has it on the whole of the chin, up to a bow below the lip.
	float broad = step(ax, 38.) * step(p.y, 1507. + .012 * ax * ax) * step(1470., p.y) * smoothstep(99., 101., p.z);
	float beard = max(max(max(over * beardA.x, max(soul * beardA.y, broad * min(beardA.x, min(beardA.z, beardA.w)))), max(chin * beardA.z, beside * min(beardA.x, beardA.z))), max(max(jaw * beardA.w, max(cheek, round_) * beardB.x), under_ * beardA.w));
	// The moustache hangs over the lip's edge; everything else keeps off it.
	// Of a full one no skin shows round the mouth but the lower lip, wherever that is.
	float open_ = step(.05, mouth.z);
	vec2 lip_ = vec2(lipWidth() + mix(1., 2., open_), 6.6 + .9 * mouth.z);
	float bow_ = whole * step(part, .4) * smoothstep(1.04, .96, length((m - vec2(0., mouth.w - .3 * mouth.z)) / lip_) + .05 * barbs(ax * .8, of + 2.));
	// From the moustache its edge falls onto the cheek, and rises again before the ear.
	float falls = 1547. - 21. * smoothstep(20., 36., ax) + .055 * max(0., ax - 45.) * max(0., ax - 45.) + mix(1.6, 5.5, beardB.x) * barbs(ax * .3, of) * smoothstep(4., 14., ax);
	float hugs = whole * step(1505., p.y) * smoothstep(.6, -.6, p.y - falls) * (1. - bow_);
	beard = max(beard, hugs);
	// Drawn with the razor: a line along the jaw, one under the nose and a dot below the lip.
	beard = max(beard, thin * max(smoothstep(.5, -.5, abs(p.y - 1545.6 + .011 * ax * ax) - 2.5 * smoothstep(34., 12., ax)) * step(.8, ax), smoothstep(1.06, .94, length((q - vec2(0., 1516.5)) / vec2(3.6, 3.)))));
	// Under the jaw it narrows to the ear, and ends there in hairs.
	float ends_ = smoothstep(-1.5, 1.5, p.z - 56. - 1.3 * max(0., -jawed_ - 2.) - 9. * barbs(p.y * .3, of + 3.));
	beard = smoothstep(.25, .35, beard) * max(max(clear_, hugs), step(.5, over * beardA.x) * max(lies, step(1536.5, p.y))) * step(vZone.y, .5) * max(step(ax, 76.) * ends_, jaw * beardA.w * step(beardB.x, .5) * (1. - whole)) * (1. - bow_);
	// And whiskers go on up before the ear, into the hair.
	beard = max(beard, step(beardA.z, -.5) * step(1550., p.y) * step(p.y, 1622.) * smoothstep(-.6, .6, p.z - 53.) * smoothstep(-.6, .6, 71. + 1.6 * barbs(p.y * .4, of) - p.z) * step(50., ax) * step(vZone.y, .5));
	// It lies in strokes that run down and apart from the nose, and of a full one the moustache stands out.
	vec2 fan = vec2(atan(ax, 1562. - p.y) * 24., length(vec2(ax, 1562. - p.y)) / 11.); float dark_ = dot(beardTone, vec3(.3, .59, .11));
	float lay = hairs(fan, of, .17, min(.5, .3 * fine)) * smoothstep(1.4, .5, fine);
	lay = max(lay, whole * beardB.x * step(ax, 40.) * stroke(q, vec2(24., 1541.), vec2(35., 1535.), vec2(35., 1519.), .9));
	// White hair is grey on the cheeks yet.
	vec3 own_ = beardTone * (1. - .46 * smoothstep(.3, .5, dark_) * smoothstep(14., 46., ax) * smoothstep(1484., 1516., p.y));
	if (shortBeard.x > 0.) {
		// The chin catches more silver than the sides. Let some skin show
		// through a close cut and follow the actual upper lip when it moves.
		float grain = barbs(ax * .61, of);
		float chin_ = smoothstep(0.,16.,-part);
		float white = shortBeard.y * (.36 + .96 * chin_) * (.8 + .3 * grain);
		own_ = mix(own_,vec3(.68,.65,.61),shortBeard.x * clamp(white,0.,1.));
		float width_ = along_ + .07 * grain;
		float cropped = smoothstep(8.,14.,-part+2.*grain) * smoothstep(1.25,.76,width_)
			* smoothstep(-4.,1.,jawed_) * smoothstep(60.,92.,p.z);
		float side_ = smoothstep(.64,1.22,width_) * (.18 + .26 * grain);
		float short_ = max(max(cropped,laid*smoothstep(60.,92.,p.z)),beard*side_);
		// What goes round the mouth is one band from the moustache's tips to the chin, with ends of hair.
		if (lies * beardA.z > .5) {
			float deep_ = -part, out_ = 1.27 - .00045 * pow(max(0., deep_ - 6.), 2.) + .04 * barbs(p.y * .45, of), in_ = barbs(p.y * .5, of + 4.);
			float band_ = max(smoothstep(-.02, .02, along_ - 1.06 + .05 * in_), smoothstep(-.6, .6, deep_ - 13.5 + 4. * along_ * along_ + 1.6 * barbs(ax * .6, of + 5.)));
			band_ = max(band_, smoothstep(-.03, .03, .2 + .06 * in_ - along_) * step(7.5, deep_));
			short_ = max(over, band_ * smoothstep(.02, -.02, along_ - out_) * step(-3., deep_) * smoothstep(-5., -1., jawed_) * smoothstep(78., 90., p.z));
		}
		beard = mix(beard,short_,max(shortBeard.x, lies * beardA.z));
	}
	// Follow the actual lip contours, including the upper lip's lift on a
	// vowel. Let the tips overlap the vermilion but never hide the opening.
	// As the upper lip tapers, fade the irregular ends of the whiskers
	// and leave the corner of the mouth visible even in profile.
	float corner_ = smoothstep(.38, .89, along_);
	float tips_ = .32 * barbs(ax * .7, of + 6.) * (1. - corner_);
	float clearLip_ = smoothstep(-.45, .45, (.85 + .21 * corner_) * upper_ + .42 * corner_ + tips_ - part)
		* smoothstep(-.45, .45, part + gape + .77 * lower_)
		* (1. - smoothstep(.93, 1.04, along_));
	beard *= 1. - clearLip_ * step(.5, beardA.x);
	// The painted roots under a full beard taper at the jaw, before the neck.
	beard *= mix(1., smoothstep(-5., 1., jawed_), whole * step(.5, beardB.x));
	// The light comes from above: a moustache is dark where it hangs, and a little lighter where it leaves the lip.
	own_ *= mix(1., mix(.78, 1.3, smoothstep(.1, .85, tuft)), lies * step(.5, over));
	// Some of its hairs catch the light.
	own_ = mix(own_, own_ * 2.1 + .015, .75 * hairs(fan * vec2(1.1, .55), of + 6., .34, min(.5, .3 * fine)) * smoothstep(1.6, .5, fine) * lies * step(.5, over));
	// It lies in locks, one lighter than the other, and is dark where it goes under the jaw.
	float locks = mist(vec3(fan.x * .55, fan.y * .35, of)) + .5 * mist(vec3(fan.x * 1.3, fan.y * .5, of + 3.)) - .75;
	own_ *= 1. + .75 * locks - .2 * smoothstep(1512., 1488., p.y);
	vec3 grown = mix(own_, dark_ < .035 ? own_ * 2.1 + .012 : own_ * .58, .8 * lay * (1. - beardB.z));
	// Shaven it is a tint of the skin that fades away upward and to the ears.
	float faded = smoothstep(0., 14., 1545. + .050 * max(0., ax - 47.) * max(0., ax - 47.) - p.y) * smoothstep(52., 82., p.z) * smoothstep(74., 58., ax);
	// A few days' growth is a crescent on the chin that thins out along the jaw, its upper edge short hairs,
	float high = mix(12., 1.4, smoothstep(12., 54., ax)) + (5.5 * barbs(ax * .42, of) - 1.2) * smoothstep(58., 30., ax);
	float grown_ = smoothstep(.7, -.7, jawed_ - high) * smoothstep(74., 62., ax) * mix(1., .74, smoothstep(.2, 1., jawed_ / max(high, 1.)));
	// and a soft shade that goes along the upper lip.
	float rim_ = lipped.y * sqrt(max(0., 1. - .7 * along_ * along_));
	float line_ = .56 * smoothstep(-.3, .3, part - .5 * rim_) * smoothstep(.8, -.8, part - rim_ - 3.6 * (1. - .55 * along_ * along_)) * smoothstep(1.12, .98, along_) * step(60., p.z);
	faded = mix(faded, max(grown_, line_), beardB.w);
	// The lower lip is a little darker than the face.
	c *= mix(vec3(1.), vec3(.9, .8, .78), bow_ * (1. - open_));
	return mix(c, mix(grown, mix(c * mix(vec3(.80, .72, .72), beardTone, .25), beardTone, .88 * beardB.w), beardB.z), beard * mix(mix(beardB.y, 1., .55), faded, beardB.z) * mix(1., beardB.y, beardB.z));
}
`;
