const labels = {
	building: "建物",
	city: "街並み・橋",
	fittings: "建築部材・内装",
	outdoor: "屋外設備・石碑",
};

/** The verified snapshot keeps the filter labels and SVG paths in two
 * dictionaries in page.js. Update those literals only, never load a script
 * from a different report. The original city skyline stays with city. */
export function sceneryFilters(script: string) {
	const label = 'city:"街・建物"';
	const icon = 'city:"M3 21V5h10v16';
	if (!script.includes(label) || !script.includes(icon))
		throw new Error("部品図鑑の分類を確認してください");
	const paths = {
		building: "M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7",
		fittings: "M4 3h16v18H4zM12 3v18M4 12h16",
		outdoor: "M8 6l4-4 4 4-1 6H9zM7 6h10M12 12v9M8 21h8",
	};
	return script
		.replace(label, `...${JSON.stringify(labels)}`)
		.replace(icon, `...${JSON.stringify(paths)},${icon}`);
}

// Each kind of a generator produces the same class of object.
const groups: Record<keyof typeof labels, string[]> = {
	building: [
		"algorithms/house",
		"algorithms/norse-house",
		"algorithms/japanese-house",
		"algorithms/landmark",
		"algorithms/castle",
		"algorithms/station",
	],
	city: [
		"algorithms/american-city",
		"algorithms/americas-town",
		"algorithms/atlantis",
		"algorithms/bridge",
		"algorithms/edo",
		"algorithms/european-town",
		"algorithms/frontier",
		"algorithms/greek-town",
		"algorithms/grounds",
		"algorithms/hades",
		"algorithms/india",
		"algorithms/japan-streets",
		"algorithms/jetty",
		"algorithms/manhattan",
		"algorithms/medina",
		"algorithms/nyc",
		"algorithms/olympus",
		"algorithms/urban-park",
		"algorithms/venice",
		"models/recipes/jetty",
	],
	fittings: [
		"algorithms/floors",
		"algorithms/rooms",
		"algorithms/vault",
		"algorithms/climbs#stairs",
		"algorithms/climbs#ramp",
		"things/door",
		"things/floor",
		"things/gate",
		"things/pillar",
		"things/window",
		"parts/household/E04_front_door",
		"parts/household/H01_floorboards",
		"parts/household/H02_wall",
		"parts/household/H03_ceiling",
		"parts/household/H04_room_door",
		"parts/household/H05_window",
		"parts/household/H06_french_window",
		"parts/household/H07_curtain_rail",
	],
	outdoor: [
		"algorithms/fountain",
		"things/bollard",
		"things/fence",
		"things/fountain",
		"things/hitchrail",
		"things/lamppost",
		"things/monument",
		"things/stall",
		"things/stele",
		"things/watertower",
		"things/well",
	],
};
const categories = new Map(
	Object.entries(groups).flatMap(([category, ids]) =>
		ids.map((id) => [id, category] as const),
	),
);

/** Both copies (models and parts) use the same vocabulary, while e.g. the
 * two towns' lanterns differ. Only whole buildings belong in "building". */
type Category =
	| "outdoor"
	| "fittings"
	| "home"
	| "machine"
	| "life"
	| "land"
	| "space"
	| "misc";

const scenery: Record<string, [Category, string]> = {
	"american-city/crossing-go": ["outdoor", "歩行者用信号機、青信号"],
	"american-city/walk": ["outdoor", "歩行者用信号機"],
	"american-city/signal": ["outdoor", "交通信号機、信号"],
	"american-city/fireplug": ["outdoor", "消火栓"],
	"americas-town/acalli": ["machine", "舟、カヌー"],
	"americas-town/maizeBasket": ["home", "トウモロコシのかご、籠"],
	"americas-town/metate": ["home", "石皿、すり石"],
	"americas-town/urpu": ["home", "壺、土器"],
	"castle/bell": ["misc", "鐘"],
	"castle/butt": ["misc", "弓の的、標的"],
	"castle/cresset": ["home", "かがり火、照明"],
	"castle/gargoyle": ["fittings", "ガーゴイル、雨どい"],
	"castle/hamper": ["home", "野菜かご、籠"],
	"castle/haycart": ["machine", "荷車、干し草の車"],
	"castle/hinge": ["fittings", "扉の蝶番"],
	"castle/rick": ["home", "干し草の山、飼料"],
	"castle/shield_chevron": ["misc", "山形紋の盾、防具"],
	"castle/shield_cross": ["misc", "十字紋の盾、防具"],
	"castle/shield_lily": ["misc", "百合紋の盾、防具"],
	"castle/shield_lozenge": ["misc", "菱形紋の盾、防具"],
	"castle/shield_tower": ["misc", "塔の紋の盾、防具"],
	"castle/spearrack": ["misc", "槍と盾の武器掛け"],
	"castle/trebuchet": ["machine", "投石機、攻城兵器"],
	"castle/tun": ["home", "ビール樽、たる"],
	"castle/vane": ["fittings", "屋根の風見"],
	"castle/windlass": ["machine", "巻き上げ機、ウインチ"],
	"castle/woodpile": ["home", "薪、まきの山"],
	"edo/amida": ["misc", "阿弥陀如来坐像、仏像、彫刻"],
	"edo/edo-bucket": ["home", "桶、おけ"],
	"edo/edo-lantern": ["home", "提灯、ちょうちん、照明"],
	"edo/edo-pail": ["home", "手桶、おけ"],
	"edo/edo-paper": ["home", "紙、和紙"],
	"edo/edo-silk": ["home", "絹、反物、布"],
	"european-town/cask": ["home", "木樽、たる"],
	"european-town/potted": ["life", "鉢植え、植木鉢"],
	"european-town/produce": ["home", "青果、野菜、食材"],
	"european-town/ringKnocker": ["fittings", "扉のノッカー"],
	"european-town/urn": ["home", "壺、つぼ"],
	"fountains/fountain-abundance": ["misc", "噴水の彫刻、豊穣の像"],
	"fountains/fountain-angel": ["misc", "噴水の彫刻、天使の像"],
	"fountains/fountain-charger": ["misc", "噴水の彫刻、馬の像"],
	"fountains/fountain-conch": ["misc", "噴水の彫刻、ほら貝の像"],
	"fountains/fountain-health": ["misc", "噴水の彫刻、健康の像"],
	"fountains/fountain-horse": ["misc", "噴水の彫刻、馬の像"],
	"fountains/fountain-laurel": ["misc", "噴水の彫刻、月桂樹"],
	"fountains/fountain-lion": ["misc", "噴水の彫刻、ライオンの像"],
	"fountains/fountain-ocean": ["misc", "噴水の彫刻、海神の像"],
	"fountains/fountain-reins": ["misc", "噴水の彫刻、手綱"],
	"fountains/fountain-river": ["misc", "噴水の彫刻、川の像"],
	"fountains/fountain-sheaf": ["misc", "噴水の彫刻、麦束"],
	"frontier/saddle": ["misc", "鞍、馬具、くら"],
	"garden/barrier-stone": ["land", "関守石、庭石"],
	"garden/basin-rough": ["home", "手水鉢、つくばい"],
	"garden/basin-round": ["home", "手水鉢、つくばい"],
	"garden/broom": ["home", "竹箒、ほうき、掃除道具"],
	"garden/knocker": ["home", "ししおどしの筒、鹿威し"],
	"garden/knocker-stand": ["home", "ししおどしの杭、鹿威し"],
	"garden/lantern-hanging": ["home", "釣灯籠、照明"],
	"garden/lantern-planted": ["home", "生け込み灯籠、照明"],
	"garden/lantern-snow": ["home", "雪見灯籠、照明"],
	"garden/lantern-tall": ["home", "春日灯籠、照明"],
	"garden/rake": ["home", "熊手、くまで、掃除道具"],
	"garden/ridge-end": ["fittings", "鬼瓦、屋根"],
	"garden/sandals": ["home", "草履、ぞうり、サンダル、履物"],
	"garden/step-stone": ["land", "沓脱石、庭石"],
	"garden/stone-flat-a": ["land", "平石、庭石"],
	"garden/stone-flat-b": ["land", "平石、庭石"],
	"garden/stone-low-a": ["land", "伏せ石、庭石"],
	"garden/stone-low-b": ["land", "伏せ石、庭石"],
	"garden/stone-low-c": ["land", "伏せ石、庭石"],
	"garden/stone-tall-a": ["land", "立石、庭石"],
	"garden/stone-tall-b": ["land", "立石、庭石"],
	"garden/stone-tall-c": ["land", "立石、庭石"],
	"garden/straw-cap": ["home", "藁ぼっち、わら"],
	"garden/straw-crown": ["home", "雪吊りの頭飾り、わら"],
	"garden/straw-mat": ["home", "円座、敷物"],
	"garden/tile-eaves": ["fittings", "軒瓦、屋根"],
	"garden/water-ladle": ["home", "柄杓、ひしゃく"],
	"greek-town/apollo": ["misc", "アポロン像、ブロンズ彫刻、銅像"],
	"greek-town/ares": ["misc", "アレス像、ブロンズ彫刻、銅像"],
	"greek-town/athena": ["misc", "アテナ像、ブロンズ彫刻、銅像"],
	"greek-town/athenaUnarmed": ["misc", "アテナ像、ブロンズ彫刻、銅像"],
	"greek-town/basket": ["home", "かご、籠"],
	"greek-town/doric": ["fittings", "ドリス式の柱、円柱"],
	"greek-town/heracles": ["misc", "ヘラクレス像、ブロンズ彫刻、銅像"],
	"greek-town/hydria": ["home", "水がめ、壺"],
	"greek-town/nike": ["misc", "ニケ像、ブロンズ彫刻、銅像"],
	"greek-town/orator": ["misc", "弁論家の像、ブロンズ彫刻、銅像"],
	"greek-town/poseidon": ["misc", "ポセイドン像、ブロンズ彫刻、銅像"],
	"greek-town/spout": ["outdoor", "泉の水の出し口、吐水口"],
	"greek-town/zeus": ["misc", "ゼウス像、ブロンズ彫刻、銅像"],
	"han-market/drum": ["misc", "吊り鼓、太鼓、楽器"],
	"han-market/ewer": ["home", "注ぎ器、水差し"],
	"han-market/jar": ["home", "酒壺、つぼ"],
	"han-market/tile": ["fittings", "瓦当、屋根瓦"],
	"medina/alem": ["fittings", "ドームの頂飾り、三日月"],
	"medina/basket": ["home", "果物かご、籠"],
	"medina/bins": ["home", "香辛料の箱、スパイス"],
	"medina/bolts": ["home", "反物、布"],
	"medina/bowls": ["home", "鉢、皿、食器"],
	"medina/copper": ["home", "銅の鍋、水差し、調理器具"],
	"medina/crock": ["home", "蓋付きの壺、かめ"],
	"medina/gate": ["fittings", "門、両開きの扉"],
	"medina/herb": ["life", "バジル、ハーブ、鉢植え"],
	"medina/jar": ["home", "水がめ、壺"],
	"medina/lantern": ["home", "吊りランプ、ランタン、照明"],
	"medina/palm": ["life", "ナツメヤシ、ヤシの木"],
	"medina/pots": ["home", "ポット、水差し、食器"],
	"medina/roshan": ["fittings", "木格子の出窓"],
	"medina/rug": ["home", "絨毯、じゅうたん、敷物"],
	"medina/rugs": ["home", "絨毯、じゅうたん、敷物"],
	"medina/scales": ["machine", "天秤、はかり"],
	"medina/spice": ["home", "香辛料、スパイス"],
	"medina/stool": ["home", "スツール、椅子"],
	"medina/takhrim": ["fittings", "半円窓、色ガラス"],
	"medina/tray": ["home", "銅のお盆、トレイ"],
	"ringtown/bean": ["life", "豆、野菜、つる植物"],
	"ringtown/blossom": ["life", "花、低木"],
	"ringtown/buoymodel": ["space", "観測ブイの模型"],
	"ringtown/cart": ["machine", "手押し車、台車"],
	"ringtown/chard": ["life", "フダンソウ、チャード、野菜"],
	"ringtown/circulator": ["machine", "循環ポンプ"],
	"ringtown/extinguisher": ["home", "消火器、救急箱"],
	"ringtown/lantern": ["outdoor", "街路灯、街灯、照明"],
	"ringtown/lettuce": ["life", "レタス、野菜"],
	"ringtown/reactor": ["machine", "藻の培養装置"],
	"ringtown/ringmodel": ["space", "宇宙ステーションの模型"],
	"ringtown/rockery": ["land", "水槽の岩、サンゴ"],
	"ringtown/scanner": ["machine", "スキャナー、検査機"],
	"ringtown/shipmodel": ["space", "宇宙船の模型"],
	"ringtown/shrub": ["life", "低木、植え込み"],
	"ringtown/stretcher": ["home", "担架、ストレッチャー"],
	"ringtown/terminal": ["machine", "案内端末、案内板"],
	"ringtown/tomato": ["life", "トマト、野菜"],
	"ringtown/trail": ["life", "つる植物、垂れ下がる草"],
	"ringtown/workpiece": ["machine", "モーター、電動機"],
	"steamtown/balustrade": ["fittings", "石の欄干、手すり"],
	"steamtown/barrel": ["home", "樽、たる、木樽"],
	"steamtown/bench": ["home", "ベンチ、長椅子、腰掛け"],
	"steamtown/cafechair": ["home", "カフェの椅子、椅子、いす、腰掛け"],
	"steamtown/cafetable": ["home", "カフェのテーブル、机"],
	"steamtown/chest": ["home", "収納箱、チェスト"],
	"steamtown/entrance": ["fittings", "玄関の扉、ドア"],
	"steamtown/hydrant": ["outdoor", "消火栓"],
	"steamtown/mooring": ["outdoor", "飛行船の係留設備"],
	"steamtown/postbox": ["outdoor", "郵便ポスト、ポスト"],
	"steamtown/pump": ["machine", "手押しポンプ、井戸ポンプ"],
	"steamtown/topiary": ["life", "鉢植え、植木、トピアリー"],
	"steamtown/trough": ["life", "花のプランター、鉢植え"],
	"town/bin": ["home", "ごみ箱、くずかご"],
	"town/bollard": ["outdoor", "車止め、ボラード"],
	"town/cabinet": ["machine", "配電盤、電気設備"],
	"town/cables": ["machine", "配線、ケーブル"],
	"town/cargo": ["misc", "貨物、パレット、荷物"],
	"town/cooler": ["machine", "エアコン、室外機"],
	"town/crate": ["home", "箱、コンテナ"],
	"town/door": ["fittings", "扉、ドア"],
	"town/lamp": ["outdoor", "街路灯、街灯"],
	"town/meter": ["machine", "メーター、計器"],
	"town/pipes": ["machine", "配管、パイプ"],
	"town/planter": ["life", "プランター、植え込み"],
	"town/pod": ["fittings", "張り出し部屋、増築"],
	"town/potted": ["life", "鉢植え、植木鉢"],
	"town/produce": ["home", "青果、野菜、食材"],
	"town/rail": ["outdoor", "柵、手すり"],
	"town/sconce": ["home", "壁灯、照明"],
	"town/stall": ["outdoor", "屋台、露店"],
	"town/stool": ["home", "スツール、椅子"],
	"town/table": ["home", "テーブル、机、食卓"],
	"town/vending": ["machine", "自動販売機、自販機"],
	"venice/venice_apple": ["home", "りんご、林檎、果物"],
	"venice/venice_basket": ["home", "かご、籠"],
	"venice/venice_bottle": ["home", "瓶、ボトル"],
	"venice/venice_capital": ["fittings", "柱頭、柱"],
	"venice/venice_goblet": ["home", "ゴブレット、グラス、食器"],
	"venice/venice_jug": ["home", "水差し、食器"],
	"venice/venice_lantern": ["home", "ランタン、照明"],
	"venice/venice_lemon": ["home", "レモン、果物"],
	"venice/venice_orange": ["home", "オレンジ、果物"],
	"venice/venice_pot": ["home", "壺、つぼ"],
	"venice/venice_ring": ["fittings", "金輪、取っ手"],
	"venice/venice_rosette": ["fittings", "花形の壁飾り"],
	"venice/venice_well": ["outdoor", "井戸"],
};

/** The simple list has paths instead of card IDs. */
export function withSceneryNames(name: string) {
	const match =
		/^(?:models\/|src\/parts\/)([^/]+)\/(?:assets\/)?([^/]+)\.glb$/.exec(name);
	const entry = match && scenery[`${match[1]}/${match[2]}`];
	return entry ? `${name}　${entry[1]}` : name;
}

/** Change only the data of the hash-checked page, before its search index is built. */
export function classifyScenery(
	html: string,
	available: ReadonlySet<string>,
	readNote: (path: string) => string,
) {
	const marker = '<script id="payload" type="application/json">';
	const at = html.indexOf(marker);
	const start = at + marker.length;
	const end = html.indexOf("</script>", start);
	if (at < 0 || end < 0) throw new Error("部品図鑑のデータがありません");
	type Card = {
		id: string;
		cat: string;
		alias?: string;
		note?: string;
		other?: string;
		avoid?: string;
		files: { src: string }[];
	};
	const payload: { data: Card[]; thumbs: Record<string, string> } = JSON.parse(
		html.slice(start, end),
	);
	// The snapshot can outlive the models. Drop their pictures before decoding them.
	const retired = new Set<string>();
	payload.data = payload.data.filter((card) => {
		if (card.cat !== "stage") return true;
		card.files = card.files.filter(({ src }) => available.has(src));
		if (!card.files.length) retired.add(card.id);
		return card.files.length > 0;
	});
	for (const src of Object.keys(payload.thumbs))
		if (src.startsWith("src/props/modelled/assets/") && !available.has(src))
			delete payload.thumbs[src];
	for (const card of payload.data) {
		// Other cards may still recommend a retired model in the snapshot.
		const links = [card.other, card.avoid].join(" ").match(/props\/[\w-]+/g);
		if (links?.some((id) => retired.has(id))) {
			const note = card.note ? readNote(card.note).replaceAll("`", "") : "";
			card.other = /^- 近い物: (.+)$/m.exec(note)?.[1] ?? "";
			card.avoid = /^- 向かない: (.+)$/m.exec(note)?.[1] ?? "";
		}
		const category =
			categories.get(card.id) ?? categories.get(card.id.split("#")[0]!);
		if (category) {
			card.cat = category;
			continue;
		}
		if (card.cat !== "city") continue;
		const key = /^(?:parts|models)\/(.+)$/.exec(card.id)?.[1];
		const entry = key ? scenery[key] : undefined;
		card.cat = entry?.[0] ?? "misc";
		if (entry) card.alias = [card.alias, entry[1]].filter(Boolean).join("、");
	}
	const json = JSON.stringify(payload).replaceAll("<", "\\u003c");
	return html.slice(0, start) + json + html.slice(end);
}
