import {
	createRootRoute,
	Link,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { features } from "../views/home-view";

function Studio() {
	const path = useLocation({ select: (location) => location.pathname });
	useEffect(() => {
		const feature = features.find(({ to }) => `${path}/`.startsWith(`${to}/`));
		document.title =
			feature?.name ?? (path === "/" ? "Generative3D" : "シアター");
	}, [path]);
	return <Outlet />;
}

export const rootRoute = createRootRoute({
	component: Studio,
	notFoundComponent: () => (
		<main className="works">
			<h1>ページがありません</h1>
			<Link to="/">ホームへ</Link>
		</main>
	),
});
