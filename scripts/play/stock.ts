/** The browser and the single-file packer must agree on the GLB for each prop. */
export function stockFor(
	prop: unknown,
	{ like = "pen", says, binding }: Readonly<Record<string, unknown>>,
) {
	if (prop === "chopsticks") return "chopsticks";
	if (prop === "pen") {
		switch (like) {
			case "quill":
			case "pencil":
			case "brush":
				return like;
			case "pen":
				return "fountain-pen";
			default:
				return;
		}
	}
	if (prop !== "letter" || says === "map") return;
	switch (binding) {
		case "pad":
			return "memo";
		case "ledger":
		case "journal":
		case "notebook":
		case "article":
			return "open-book";
		default:
			return "loose-sheet";
	}
}
