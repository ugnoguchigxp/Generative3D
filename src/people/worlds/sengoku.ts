/** Named costumes are selected explicitly, never as anonymous passers-by. */
import { kind, type Detail, type Kind, type TopCut } from "../wear-kind";
import {kimono} from "./old-japan";
import type {Role, Set} from "./world";

const black="#262630",iron="#34333e", red="#a23b2e", green="#48715a", rice="#f0e6cf", gold="#d6a858", purple="#583c61", blue="#344b62";
const dyed=[blue,purple,green,red];
const robe:TopCut={...kimono,hem:.096,obi:.047,pouch:.142,loose:.98,sleeve:1.88,sleeveEase:.04,gathers:8};
const jacket:TopCut={hem:.54,neck:"v",collar:"none",sleeve:1.66,sleeveEase:.047,cuff:"hanging",pouch:.135,ease:.036,loose:.99,flare:.087,open:[[.53,.076],[1.1,.05],[1.35,.045],[1.5,.062]]};
const shoulder:TopCut={...jacket,hem:1.045,sleeve:0,strap:.195,flare:0,ease:.029,open:[[1.04,.003],[1.21,.025],[1.39,.066],[1.5,.06]]};
const coat:TopCut={...jacket,hem:.071,sleeve:1.87,pouch:.19,sleeveEase:.051,flare:.113,open:[[.07,.122],[.9,.083],[1.35,.05],[1.5,.066]]};
const cuirass:TopCut={
    hem:1.006,waist:1.063,neck:"band",collar:"stand",ease:.036,loose:.92,padded:.012,
    sleeve:1.98,sleeveEase:.018,cuff:"plain",
    sleeveRings:[[.048,.033],[.055,.014],[.088,.037],[.096,.019],[.13,.039],[.138,.02],[.172,.039],[.18,.018],[.215,.032],[.224,0],[.294,0],[.307,.011],[.318,.005],[.456,.008],[.47,.014],[.48,0]]
};
function upper(name:string,label:string,top:TopCut,details:Detail[],dress=false){
    return kind({name,label,top,details,under:true,dress,colours:dyed});
}
function outer(name:string,label:string,top:TopCut,...details:Detail[]){
    return kind({name,label,top,details:[...details,"openBand"],colours:dyed});
}
export const sengokuTops=[
    upper("teaRobe","道服と五条の絡子",robe,["rakusu"],true),
    upper("scarletLining","紅の下着を重ねた白小袖",{...kimono,hem:.71},["scarletLining"]),
    upper("fieldArmour","当世具足の胴と七間の草摺",cuirass,["tosei"]),
    upper("fivePlateDo","黒漆五枚胴と草摺",cuirass,["tosei","fivePlate"]),
    upper("iroiroDo","紫と紅の色々威の腹巻",cuirass,["tosei","iroiro"]),
    upper("katamiKosode","草花の段片身替小袖",{...robe,pouch:.09},["katami"],true),
    upper("chihaya","胸紐と瓔珞の千早",{...robe,pouch:.184,hem:.66},["chihaya"]),
];
const vest={...jacket,sleeve:0,strap:.21,ease:.058,flare:.14,hem:.574};
export const sengokuOvers=[
    outer("yabusumaDobuku","桐矢襖文様の胴服",jacket,"yabusuma"),
    outer("kikuDobuku","黄地菊桐紋の胴服",jacket,"kikuKiri"),
    outer("kiriKataginu","五三桐の肩衣",shoulder,"kiri"),
    outer("kikyoKataginu","桔梗の肩衣",shoulder,"kikyo"),
    outer("aoiDobuku","三つ葉葵の胴服",jacket,"aoi"),
    outer("hishiDobuku","四つ菱の胴服",jacket,"hishi"),
    outer("landscapeCoat","鳥獣文様の陣羽織",vest,"beasts"),
    outer("kiriJinbaori","桐と山形の陣羽織",vest,"campBorder","kiri"),
    outer("kikyoJinbaori","桔梗の陣羽織",vest,"kikyo"),
    outer("hishiJinbaori","四つ菱の陣羽織",vest,"hishi"),
    outer("plumUchikake","梅と雪持笹の打掛",coat,"ume"),
    outer("fujiUchikake","下がり藤と亀甲の打掛",coat,"fuji"),
    outer("kiriUchikake","桐と霞の打掛",coat,"kasumi"),
];
export const stripedHakama:Kind=kind({name:"nihikiHakama",label:"白二引の袴",holds:true,colours:[green],bottom:{shape:"skirt",top:1.095,hem:.102,ease:.028,flare:.175,pleats:14},details:["waistband","nihiki"]});

type Style=NonNullable<Role["hairStyle"]>;
const mage:Style={kind:"futatsuori",bald:"horseshoe"};
const shaven:Style={kind:"buzz",bald:"none"};
const long:Style={kind:"binsogi",long:.8,part:0,bald:"none"};
const cap=["rikyuZukin","#222026"] as const;
interface Attire{
    top:[string,string];
    over?:[string,string];
    bottom?:[string,string];
    hat?:readonly [string,string];
    trim:string;
    beard?:string;
    hair?:Style;
    woman?:boolean;
    armour?:boolean;
}
function named(name:string,label:string,{top,over,bottom,hat,trim,beard="none",hair=mage,woman,armour}:Attire):Role{
    const set:Set={top:[top[0]],bottom:[bottom?.[0]??"none"],shoes:[armour?"waraji":"zori"]};
    if(over)set.over=[10,[over[0]]];
    if(armour)set.wraps=[10,["suneate"]];
    return {name,label,ages:[18,85],often:[0,0],...(woman?{women:set}:{men:set}),
        hairStyle:hair,beard:[10,[beard]],hat:[10,[hat?.[0]??"none"]],hatColours:[hat?.[1]??black],
        colours:{top:[top[1]],over:[over?.[1]??black],bottom:[bottom?.[1]??black],trim:[trim],wraps:[top[1]],shoes:[armour?"#ab8855":"#b18a5e"]},
        ...(armour&&{measures:{wrapsHigh:[.96,.96],wrapsWide:[.32,.32]}}),
    };
}
function battle(name:string,label:string,hat:string,colour:string,trim:string,beard:string,options:Partial<Attire>={}){
    return named(name,label,{armour:true,top:["fieldArmour",colour],hat:[hat,colour],bottom:["warriorLegs",blue],trim,beard,...options});
}
const house:Attire={top:["shortKimono",rice],bottom:["warriorHakama",blue],trim:rice};
const lady:Attire={top:["kosode",red],hair:long,woman:true,trim:gold};
const tea:Attire={top:["teaRobe","#a17851"],trim:"#674367",hair:shaven,hat:cap};
const hideyoshi:Attire={...house,top:["shortKimono","#d89943"],bottom:["warriorHakama","#763337"],trim:gold,beard:"goatee"};
export const sengoku:Role[]=[
    named("rikyu","千利休の木蘭色の道服と金襴の絡子",tea),
    named("rikyuBlack","千利休の墨色の道服",{...tea,top:["teaRobe","#34303a"],hat:undefined}),
    named("hideyoshi","豊臣秀吉の桐矢襖の胴服",{...hideyoshi,over:["yabusumaDobuku",purple]}),
    named("hideyoshiGold","豊臣秀吉の黄地菊桐紋の胴服",{...hideyoshi,top:["shortKimono",red],over:["kikuDobuku","#d7a53e"],bottom:["warriorHakama",purple]}),
    battle("hideyoshiBattle","豊臣秀吉の馬藺後立と鳥獣文陣羽織","barinKabuto",iron,gold,"goatee",{over:["landscapeCoat","#812e2e"]}),
    named("nobunaga","織田信長の草色の肩衣と白二引の袴",{top:["scarletLining",rice],over:["kiriKataginu",green],bottom:["nihikiHakama",green],beard:"outline",trim:rice}),
    battle("nobunagaBattle","織田信長の桃形兜と桐の陣羽織","momonariKabuto",iron,gold,"outline",{over:["kiriJinbaori","#762d33"]}),
    named("ieyasu","徳川家康の葵紋の胴服",{...house,over:["aoiDobuku",purple],beard:"moustache"}),
    battle("ieyasuBattle","徳川家康の歯朶の前立と黒い具足","shidaKabuto","#392f28","#bb9555","moustache"),
    named("mitsuhide","明智光秀の桔梗の肩衣",{...house,over:["kikyoKataginu","#546a83"]}),
    battle("mitsuhideBattle","明智光秀の桔梗の陣羽織","momonariKabuto",black,rice,"none",{over:["kikyoJinbaori","#42637a"]}),
    named("shingen","武田信玄の四つ菱の胴服",{...house,hair:shaven,beard:"circle",over:["hishiDobuku","#714435"]}),
    battle("shingenBattle","武田信玄の白毛の兜と四つ菱の陣羽織","maneKabuto",iron,gold,"circle",{hair:shaven,over:["hishiJinbaori",red]}),
    named("kenshin","上杉謙信の頭巾と僧衣",{hair:shaven,hat:["hood","#ded5c0"],top:["monkRobe",blue],trim:"#ac8755"}),
    battle("kenshinParade","上杉謙信の飯綱の前立と色々威","iizunaKabuto",black,"#ad4853","none",{hair:shaven,top:["iroiroDo",black]}),
    named("kanbei","黒田官兵衛の頭巾と茶の小袖",{top:["kosode","#806047"],trim:rice,hair:shaven,hat:["kerchief",rice]}),
    battle("kanbeiBattle","黒田官兵衛の朱塗合子形兜と黒糸威","gosuKabuto",black,"#595268","none",{hair:shaven,hat:["gosuKabuto",red],top:["fivePlateDo",black]}),
    named("masamune","伊達政宗の黒い素襖",{...house,top:["suo",black],beard:"circle",trim:gold}),
    battle("masamuneBattle","伊達政宗の弦月前立と黒漆五枚胴","crescentKabuto",black,"#86735d","circle",{top:["fivePlateDo",black],bottom:["warriorLegs","#433c4c"]}),
    named("nobushige","真田信繁の赤茶の直垂",{...house,top:["hitatare","#934236"],beard:"circle"}),
    battle("nobushigeBattle","真田信繁の鹿角と六連銭の赤備え","rokkaKabuto",red,gold,"circle",{bottom:["warriorLegs","#682f2a"]}),
    named("oichi","お市の方の梅と笹の打掛",{...lady,over:["plumUchikake","#e4cea1"],trim:"#7a3741"}),
    named("yodo","淀殿の紅地の桐と霞の打掛",{...lady,top:["kosode",rice],over:["kiriUchikake","#96313c"]}),
    named("gracia","細川ガラシャの亀甲に藤の打掛",{...lady,top:["kosode","#eee2ca"],over:["fujiUchikake","#435775"]}),
    named("kodaiin","高台院の白い被衣と小袖",{...lady,hair:shaven,hat:["veil",rice],top:["kosode","#827184"],over:["katsugi","#584764"],trim:rice}),
    named("nene","北政所の段片身替小袖",{...lady,top:["katamiKosode",rice],trim:"#763337"}),
    named("eitoku","狩野永徳の襷掛けの小袖",{...house,top:["tasukiKosode","#445255"],beard:"shadow"}),
    named("okuni","出雲阿国の黒笠と白い千早",{woman:true,hair:{kind:"bob",bald:"none"},hat:["sandogasa",black],top:["chihaya",rice],bottom:["warriorHakama",red],trim:red}),
];
