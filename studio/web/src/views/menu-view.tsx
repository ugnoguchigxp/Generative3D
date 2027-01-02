import { StudioHeader } from "../components/studio-header";
import { EpisodeGallery } from "./episode-gallery";

export function MenuView() {
	return (
		<main className="studio-menu">
			<StudioHeader title="シアター" />
			<EpisodeGallery />
		</main>
	);
}
