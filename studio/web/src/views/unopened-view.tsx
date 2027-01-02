import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ApiStatusError, messageOf } from "../api";
import { Versions } from "../domains/editor/history";
import { serverOf } from "../domains/works/server";

/** A work that could not be opened. If it is there and cannot be read, one of its other versions may be. */
export function UnopenedView({
	id,
	error,
	onOpen,
	back = <Link to="/theater">エピソード一覧へ</Link>,
}: {
	id: string;
	error: unknown;
	/** There is another version now: it is to be opened. */
	onOpen: () => void;
	back?: ReactNode;
}) {
	const [failed, fail] = useState<unknown>();
	const [going, setGoing] = useState(false);
	async function goTo(to: number) {
		const server = serverOf(id);
		setGoing(true);
		try {
			await server.goTo({ revision: await server.revision(), to });
			onOpen();
		} catch (error) {
			fail(error);
		}
		setGoing(false);
	}
	return (
		<main className="works">
			<h1>作品を開けませんでした</h1>
			<p role="alert">{messageOf(failed ?? error)}</p>
			{error instanceof ApiStatusError && error.status >= 500 && (
				<section aria-labelledby="others">
					<h2 id="others">前の版から開く</h2>
					<p>版を選ぶと、その版から続けられます。ほかの版は残ります。</p>
					<Versions
						id={id}
						revision={0}
						locked={going}
						onGo={(version) => void goTo(version)}
					/>
				</section>
			)}
			{back}
		</main>
	);
}
