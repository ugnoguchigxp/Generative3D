import { createRouter } from "@tanstack/react-router";
import { chatRoute, chatStartRoute, lessonsRoute } from "./routes/chat-route";
import { editorRoute } from "./routes/editor-route";
import { episodeEditorRoute } from "./routes/episode-editor-route";
import {
	homeRoute,
	theaterRoute,
	backdropsRoute,
	peopleRoute,
	partsRoute,
	propReviewRoute,
} from "./routes/home-route";
import { rootRoute } from "./routes/root-route";
import { scenesRoute } from "./routes/scenes-route";
import {
	simulationsRoute,
	forkliftRoute,
	carRoute,
} from "./routes/simulations-route";
import { videoRoute } from "./routes/video-route";

const routeTree = rootRoute.addChildren([
	homeRoute,
	theaterRoute,
	chatStartRoute,
	lessonsRoute,
	chatRoute,
	simulationsRoute,
	forkliftRoute,
	carRoute,
	backdropsRoute,
	peopleRoute,
	partsRoute,
	propReviewRoute,
	scenesRoute,
	editorRoute,
	episodeEditorRoute,
	videoRoute,
]);
export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
