import {
	createRoute,
	lazyRouteComponent,
	useRouter,
} from "@tanstack/react-router";
import { anew, oneAtATime } from "./open-work";
import { rootRoute } from "./root-route";

const EditorView = lazyRouteComponent(
	() => import("../views/editor-view"),
	"EditorView",
);
const UnopenedView = lazyRouteComponent(
	() => import("../views/unopened-view"),
	"UnopenedView",
);

const works = oneAtATime();

export const editorRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/works/$id",
	loader: ({ params: { id }, abortController: { signal } }) =>
		works.open(id, signal, EditorView.preload),
	...anew,
	onLeave: works.close,
	pendingComponent: () => (
		<main className="works">
			<p role="status">作品を開いています…</p>
		</main>
	),
	errorComponent: function Unopened({ error }) {
		const { id } = editorRoute.useParams();
		const router = useRouter();
		return (
			<UnopenedView
				id={id}
				error={error}
				onOpen={() => void router.invalidate()}
			/>
		);
	},
	component: function Opened() {
		return <EditorView editor={editorRoute.useLoaderData()} />;
	},
});
