type Distance = { metric: "wrist" | "palm"; metres: number };
/** One tick of the two-person acting fixture, in metres. */
export function failures<T extends Distance>(values: T[]) {
	return values.filter(
		(s) =>
			!(
				Number.isFinite(s.metres) &&
				s.metres >= 0 &&
				(s.metric === "wrist" ? s.metres <= 0.035 : s.metres < 0.01)
			),
	);
}
