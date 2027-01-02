/** 秒から0〜1の進みを出す計算。どの作品でも使う。 */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** a から b までに、0から1へ。 */
export const ramp = (t: number, a: number, b: number) =>
	b > a ? clamp((t - a) / (b - a)) : t >= a ? 1 : 0;
export function ease(t: number, a: number, b: number) {
	const u = ramp(t, a, b);
	return u * u * (3 - 2 * u);
}
/** a で現れ、b で消える。 */
export const during = (t: number, a: number, b: number, edge = 0.4) =>
	Math.min(ease(t, a, a + edge), 1 - ease(t, b - edge, b));
