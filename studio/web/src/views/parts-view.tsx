import { Link } from "@tanstack/react-router";
import { StudioHeader } from "../components/studio-header";

export function PartsView() {
	return (
		<main className="studio-explain">
			<StudioHeader title="部品図鑑">
				<Link to="/parts/review">未使用候補</Link>
				<Link to="/scenes">シーン図鑑</Link>
			</StudioHeader>
			<iframe title="部品の一覧と検索" src="/assets/parts/index.html" />
		</main>
	);
}
