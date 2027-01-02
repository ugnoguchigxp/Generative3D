import type { OnFile, askFor } from "../making/build";

/** Only the published profile and its chosen appearances, without source pictures or casting notes. */
export type Profile = Pick<
	OnFile,
	"id" | "names" | "line" | "profile" | "sources" | "face" | "born" | "died"
> & {
	portrait: ReturnType<typeof askFor>;
	keywords?: string[];
	outfits?: { label: string; portrait: ReturnType<typeof askFor> }[];
};
