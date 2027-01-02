import {
	createRoute,
	Link,
	lazyRouteComponent,
	useRouter,
} from "@tanstack/react-router";
import { autoplays, watchAutoplay } from "../domains/chat/autoplay";
import { discardChatAudio } from "../domains/chat/audio";
import { takeOver } from "../domains/chat/first";
import type { Maker } from "../domains/made/maker";
import type { Room } from "../domains/made/drawn/room";
import { anew, oneAtATime } from "./open-work";
import { rootRoute } from "./root-route";

const ChatView = lazyRouteComponent(
	() => import("../views/chat-view"),
	"ChatView",
);
const UnopenedView = lazyRouteComponent(
	() => import("../views/unopened-view"),
	"UnopenedView",
);

export const chatStartRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/generative3d",
	component: lazyRouteComponent(
		() => import("../views/chat-start-view"),
		"ChatStartView",
	),
});

/** What the chat page had before it could make scenes: experiments that are reckoned, without an AI. */
export const lessonsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/generative3d/lessons",
	component: lazyRouteComponent(
		() => import("../views/explain-view"),
		"ExplainView",
	),
});

/** What makes the models of the chat that is open, and shows them. */
let made: { room: Room; maker: Maker; leave(): void } | undefined;
function closeMade() {
	made?.leave();
	made = undefined;
}

const works = oneAtATime((id) => ({
	enabled: autoplays,
	subscribe: watchAutoplay,
	read: (revision, event, signal) =>
		import("../domains/chat/speech").then(({ readChatSpeech }) =>
			readChatSpeech(id, revision, event, signal),
		),
	readEffect: (revision, target, signal) =>
		import("../domains/chat/effects").then(({ readChatEffect }) =>
			readChatEffect(id, revision, target, signal),
		),
}));

export const chatRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/generative3d/$id",
	loader: async ({ params: { id }, abortController: { signal } }) => {
		const [
			{ createTalk, earlier },
			{ versionsOf, serverOf },
			{ createRoom },
			{ createMaker },
			{ madeServerOf },
		] = await Promise.all([
			import("../domains/chat/talk"),
			import("../domains/works/server"),
			import("../domains/made/drawn/room"),
			import("../domains/made/maker"),
			import("../domains/made/server"),
		]);
		// (The work is there to be seen, even if nobody knows how it came to be so.)
		let history = await versionsOf(id).catch(() => undefined);
		const editor = await works
			.open(id, signal, ChatView.preload)
			.catch((error) => {
				discardChatAudio();
				throw error;
			});
		closeMade();
		const { session } = editor;
		const server = madeServerOf(id);
		const room = createRoom(server.view);
		const maker = createMaker(server, serverOf(id, true).ask, room);
		const show = () => room.put(session.now().saved);
		const quit = session.subscribe(show);
		show();
		made = {
			room,
			maker,
			leave() {
				quit();
				maker.close();
				room.close();
			},
		};
		const saved = session.now().saved;
		if (
			history?.revision !== undefined &&
			(history.revision !== saved.revision || history.head !== saved.version)
		)
			history = undefined;
		const talk = createTalk(
			editor,
			history ? earlier(history) : [],
			autoplays,
			made,
		);
		const request = takeOver(id);
		if (request !== undefined) void talk.send(request);
		return { editor, talk, made, history };
	},
	...anew,
	onLeave() {
		closeMade();
		works.close();
	},
	pendingComponent: () => (
		<main className="works">
			<p role="status">chat を開いています…</p>
		</main>
	),
	errorComponent: function Unopened({ error }) {
		const { id } = chatRoute.useParams();
		const router = useRouter();
		return (
			<UnopenedView
				id={id}
				error={error}
				onOpen={() => void router.invalidate()}
				back={<Link to="/generative3d">新しい chat を始める</Link>}
			/>
		);
	},
	component: function Opened() {
		const { editor, talk, made, history } = chatRoute.useLoaderData();
		return (
			<ChatView
				key={editor.session.now().saved.id}
				history={history}
				editor={editor}
				talk={talk}
				made={made}
			/>
		);
	},
});
