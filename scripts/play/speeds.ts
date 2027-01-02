/** How many times as fast as usual an episode can be played. */
export const speeds = [0.5, 1, 1.5, 2].map((speed) => ({
	value: String(speed),
	label: `${speed}倍`,
}));
