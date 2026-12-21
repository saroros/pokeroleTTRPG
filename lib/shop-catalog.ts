// Automatisch erzeugt aus der PokéAPI (deutsche Namen & Bilder). Start-Katalog für den Shop.
// Preise/Verfügbarkeit werden danach auf der Spielleitungs-Seite gepflegt (in der Datenbank).
//
// effect: "heal:7" = heilt 7 KP · "revive:50" = belebt mit 50 % KP · "cure:PSN,TOX" / "cure:ALL" = heilt Zustand
//         "tm:<move>" = bringt Attacke bei · "mega:<form>" = Mega-Stein für diese Form

export type CatalogItem = {
  slug: string;
  name: string;
  category: string;
  price: number;
  effect: string;
  enabled: boolean;
  spriteUrl: string;
  description: string;
};

export const SHOP_CATEGORIES = [
  { id: "balls", name: "Bälle", enabled: true },
  { id: "potions", name: "Tränke", enabled: true },
  { id: "status", name: "Status-Items", enabled: true },
  { id: "tms", name: "TMs", enabled: false },
  { id: "evolution", name: "Entwicklungs-Items", enabled: false },
  { id: "mega", name: "Mega-Steine", enabled: false },
  { id: "held", name: "Trage-Items", enabled: false },
  { id: "other", name: "Sonstiges", enabled: true },
] as const;

export const SHOP_CATALOG: CatalogItem[] = [
  {
    "slug": "poke-ball",
    "name": "Pokéball",
    "category": "balls",
    "price": 100,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png",
    "description": "Ein Ball, mit dem sich wilde Pokémon fangen lassen, indem man ihn auf sie wirft. Das Design ähnelt dem einer Kapsel."
  },
  {
    "slug": "great-ball",
    "name": "Superball",
    "category": "balls",
    "price": 600,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/great-ball.png",
    "description": "Ein leistungsfähiger Ball, mit dem sich wilde Pokémon leichter fangen lassen als mit einem normalen Pokéball."
  },
  {
    "slug": "ultra-ball",
    "name": "Hyperball",
    "category": "balls",
    "price": 1200,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/ultra-ball.png",
    "description": "Ein sehr leistungsfähiger Ball, mit dem sich wilde Pokémon leichter fangen lassen als mit einem Superball."
  },
  {
    "slug": "net-ball",
    "name": "Netzball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/net-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Wasser- und Käfer-Pokémon leichter fangen lassen."
  },
  {
    "slug": "dive-ball",
    "name": "Tauchball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dive-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon, die auf oder im Wasser leben, leichter fangen lassen."
  },
  {
    "slug": "nest-ball",
    "name": "Nestball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/nest-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon niedrigen Levels leichter fangen lassen."
  },
  {
    "slug": "repeat-ball",
    "name": "Wiederball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/repeat-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon leichter fangen lassen, wenn ihre Art bereits gefangen wurde."
  },
  {
    "slug": "timer-ball",
    "name": "Timerball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/timer-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon umso leichter fangen lassen, je mehr Handlungen das Ziel ausgeführt hat."
  },
  {
    "slug": "luxury-ball",
    "name": "Luxusball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/luxury-ball.png",
    "description": "Ein behaglicher Ball, der wilde Pokémon veranlasst, nach dem Fang schneller zutraulich zu werden."
  },
  {
    "slug": "premier-ball",
    "name": "Premierball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/premier-ball.png",
    "description": "Ein eher seltener Ball, der als Reminiszenz an irgendein Ereignis hergestellt wurde."
  },
  {
    "slug": "dusk-ball",
    "name": "Finsterball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dusk-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon in der Nacht leichter fangen lassen."
  },
  {
    "slug": "heal-ball",
    "name": "Heilball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/heal-ball.png",
    "description": "Ein wohltuender Ball, der alle KP des gefangenen Pokémon wieder auffüllt und alle Statusprobleme behebt."
  },
  {
    "slug": "quick-ball",
    "name": "Flottball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/quick-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon, die dich noch nicht bemerkt haben, leichter fangen lassen."
  },
  {
    "slug": "level-ball",
    "name": "Levelball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/level-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon umso leichter fangen lassen, je niedriger ihr Level im Vergleich zu deinem Pokémon ist."
  },
  {
    "slug": "lure-ball",
    "name": "Köderball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/lure-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon, die auf oder im Wasser leben, leichter fangen lassen."
  },
  {
    "slug": "moon-ball",
    "name": "Mondball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/moon-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon, die sich durch einen Mondstein entwickeln, leichter fangen lassen."
  },
  {
    "slug": "friend-ball",
    "name": "Freundesball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/friend-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, der die Sympathie von gefangenen Pokémon sofort ansteigen lässt."
  },
  {
    "slug": "love-ball",
    "name": "Sympaball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/love-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon leichter fangen lassen, die ein anderes Geschlecht haben als dein Pokémon."
  },
  {
    "slug": "heavy-ball",
    "name": "Schwerball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/heavy-ball.png",
    "description": "Ein Ball, der sich besonders gut eignet, um Pokémon mit hohem Körpergewicht zu fangen."
  },
  {
    "slug": "fast-ball",
    "name": "Turboball",
    "category": "balls",
    "price": 1000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/fast-ball.png",
    "description": "Ein etwas ungewöhnlicher Ball, mit dem sich Pokémon, die schnell weglaufen, leichter fangen lassen."
  },
  {
    "slug": "potion",
    "name": "Trank",
    "category": "potions",
    "price": 500,
    "effect": "heal:7",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/potion.png",
    "description": "Hilft bei Wunden. Füllt die KP eines Pokémon um 20 Punkte auf."
  },
  {
    "slug": "super-potion",
    "name": "Supertrank",
    "category": "potions",
    "price": 1000,
    "effect": "heal:15",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/super-potion.png",
    "description": "Hilft bei Wunden. Füllt die KP eines Pokémon um 60 Punkte auf."
  },
  {
    "slug": "hyper-potion",
    "name": "Hypertrank",
    "category": "potions",
    "price": 2500,
    "effect": "heal:30",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/hyper-potion.png",
    "description": "Hilft bei Wunden. Füllt die KP eines Pokémon um 120 Punkte auf."
  },
  {
    "slug": "max-potion",
    "name": "Top-Trank",
    "category": "potions",
    "price": 5000,
    "effect": "heal:999",
    "enabled": false,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/max-potion.png",
    "description": "Hilft bei Wunden. Füllt die KP eines Pokémon wieder vollständig auf."
  },
  {
    "slug": "revive",
    "name": "Beleber",
    "category": "potions",
    "price": 3000,
    "effect": "revive:50",
    "enabled": false,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/revive.png",
    "description": "Eine Medizin, die ein kampfunfähiges Pokémon wiederbelebt. Die Hälfte der maximalen KP wird aufgefüllt."
  },
  {
    "slug": "max-revive",
    "name": "Top-Beleber",
    "category": "potions",
    "price": 6000,
    "effect": "revive:100",
    "enabled": false,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/max-revive.png",
    "description": "Eine Medizin, die ein kampfunfähiges Pokémon wiederbelebt. Die KP werden vollständig wieder aufgefüllt."
  },
  {
    "slug": "antidote",
    "name": "Gegengift",
    "category": "status",
    "price": 500,
    "effect": "cure:PSN,TOX",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/antidote.png",
    "description": "Ein Spray, das ein Pokémon von Vergiftungen heilt."
  },
  {
    "slug": "paralyze-heal",
    "name": "Para-Heiler",
    "category": "status",
    "price": 500,
    "effect": "cure:PAR",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/paralyze-heal.png",
    "description": "Ein Spray, das ein Pokémon von Paralyse heilt."
  },
  {
    "slug": "burn-heal",
    "name": "Feuerheiler",
    "category": "status",
    "price": 500,
    "effect": "cure:BRN",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/burn-heal.png",
    "description": "Ein Spray, das ein Pokémon von Verbrennungen heilt."
  },
  {
    "slug": "ice-heal",
    "name": "Eisheiler",
    "category": "status",
    "price": 500,
    "effect": "cure:FRZ",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/ice-heal.png",
    "description": "Ein Spray, das ein eingefrorenes Pokémon auftaut."
  },
  {
    "slug": "awakening",
    "name": "Aufwecker",
    "category": "status",
    "price": 500,
    "effect": "cure:SLP",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/awakening.png",
    "description": "Ein Spray, das ein schläfriges Pokémon wieder munter macht."
  },
  {
    "slug": "full-heal",
    "name": "Hyperheiler",
    "category": "status",
    "price": 500,
    "effect": "cure:ALL",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/full-heal.png",
    "description": "Ein Spray, das alle Statusprobleme eines Pokémon behebt."
  },
  {
    "slug": "tm-thunderbolt",
    "name": "TM Donnerblitz",
    "category": "tms",
    "price": 10000,
    "effect": "tm:thunderbolt",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-electric.png",
    "description": ""
  },
  {
    "slug": "tm-flamethrower",
    "name": "TM Flammenwurf",
    "category": "tms",
    "price": 10000,
    "effect": "tm:flamethrower",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fire.png",
    "description": ""
  },
  {
    "slug": "tm-ice-beam",
    "name": "TM Eisstrahl",
    "category": "tms",
    "price": 10000,
    "effect": "tm:ice-beam",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-ice.png",
    "description": ""
  },
  {
    "slug": "tm-surf",
    "name": "TM Surfer",
    "category": "tms",
    "price": 10000,
    "effect": "tm:surf",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-water.png",
    "description": ""
  },
  {
    "slug": "tm-earthquake",
    "name": "TM Erdbeben",
    "category": "tms",
    "price": 15000,
    "effect": "tm:earthquake",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-ground.png",
    "description": ""
  },
  {
    "slug": "tm-psychic",
    "name": "TM Psychokinese",
    "category": "tms",
    "price": 10000,
    "effect": "tm:psychic",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-psychic.png",
    "description": ""
  },
  {
    "slug": "tm-shadow-ball",
    "name": "TM Spukball",
    "category": "tms",
    "price": 10000,
    "effect": "tm:shadow-ball",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-ghost.png",
    "description": ""
  },
  {
    "slug": "tm-energy-ball",
    "name": "TM Energieball",
    "category": "tms",
    "price": 10000,
    "effect": "tm:energy-ball",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-grass.png",
    "description": ""
  },
  {
    "slug": "tm-sludge-bomb",
    "name": "TM Matschbombe",
    "category": "tms",
    "price": 10000,
    "effect": "tm:sludge-bomb",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-poison.png",
    "description": ""
  },
  {
    "slug": "tm-dragon-pulse",
    "name": "TM Drachenpuls",
    "category": "tms",
    "price": 10000,
    "effect": "tm:dragon-pulse",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-dragon.png",
    "description": ""
  },
  {
    "slug": "tm-dark-pulse",
    "name": "TM Finsteraura",
    "category": "tms",
    "price": 10000,
    "effect": "tm:dark-pulse",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-dark.png",
    "description": ""
  },
  {
    "slug": "tm-flash-cannon",
    "name": "TM Lichtkanone",
    "category": "tms",
    "price": 10000,
    "effect": "tm:flash-cannon",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-steel.png",
    "description": ""
  },
  {
    "slug": "tm-x-scissor",
    "name": "TM Kreuzschere",
    "category": "tms",
    "price": 10000,
    "effect": "tm:x-scissor",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-bug.png",
    "description": ""
  },
  {
    "slug": "tm-rock-slide",
    "name": "TM Steinhagel",
    "category": "tms",
    "price": 5000,
    "effect": "tm:rock-slide",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-rock.png",
    "description": ""
  },
  {
    "slug": "tm-iron-tail",
    "name": "TM Eisenschweif",
    "category": "tms",
    "price": 15000,
    "effect": "tm:iron-tail",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-steel.png",
    "description": ""
  },
  {
    "slug": "tm-dig",
    "name": "TM Schaufler",
    "category": "tms",
    "price": 10000,
    "effect": "tm:dig",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-ground.png",
    "description": ""
  },
  {
    "slug": "tm-fly",
    "name": "TM Fliegen",
    "category": "tms",
    "price": 10000,
    "effect": "tm:fly",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-flying.png",
    "description": ""
  },
  {
    "slug": "tm-brick-break",
    "name": "TM Durchbruch",
    "category": "tms",
    "price": 5000,
    "effect": "tm:brick-break",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fighting.png",
    "description": ""
  },
  {
    "slug": "tm-aerial-ace",
    "name": "TM Aero-Ass",
    "category": "tms",
    "price": 2500,
    "effect": "tm:aerial-ace",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-flying.png",
    "description": ""
  },
  {
    "slug": "tm-hyper-beam",
    "name": "TM Hyperstrahl",
    "category": "tms",
    "price": 20000,
    "effect": "tm:hyper-beam",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-normal.png",
    "description": ""
  },
  {
    "slug": "tm-solar-beam",
    "name": "TM Solarstrahl",
    "category": "tms",
    "price": 20000,
    "effect": "tm:solar-beam",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-grass.png",
    "description": ""
  },
  {
    "slug": "tm-fire-blast",
    "name": "TM Feuersturm",
    "category": "tms",
    "price": 15000,
    "effect": "tm:fire-blast",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fire.png",
    "description": ""
  },
  {
    "slug": "tm-thunder",
    "name": "TM Donner",
    "category": "tms",
    "price": 15000,
    "effect": "tm:thunder",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-electric.png",
    "description": ""
  },
  {
    "slug": "tm-blizzard",
    "name": "TM Blizzard",
    "category": "tms",
    "price": 15000,
    "effect": "tm:blizzard",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-ice.png",
    "description": ""
  },
  {
    "slug": "tm-hydro-pump",
    "name": "TM Hydropumpe",
    "category": "tms",
    "price": 15000,
    "effect": "tm:hydro-pump",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-water.png",
    "description": ""
  },
  {
    "slug": "tm-stone-edge",
    "name": "TM Steinkante",
    "category": "tms",
    "price": 15000,
    "effect": "tm:stone-edge",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-rock.png",
    "description": ""
  },
  {
    "slug": "tm-giga-drain",
    "name": "TM Gigasauger",
    "category": "tms",
    "price": 5000,
    "effect": "tm:giga-drain",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-grass.png",
    "description": ""
  },
  {
    "slug": "tm-close-combat",
    "name": "TM Nahkampf",
    "category": "tms",
    "price": 20000,
    "effect": "tm:close-combat",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fighting.png",
    "description": ""
  },
  {
    "slug": "tm-play-rough",
    "name": "TM Knuddler",
    "category": "tms",
    "price": 10000,
    "effect": "tm:play-rough",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fairy.png",
    "description": ""
  },
  {
    "slug": "tm-u-turn",
    "name": "TM Kehrtwende",
    "category": "tms",
    "price": 5000,
    "effect": "tm:u-turn",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-bug.png",
    "description": ""
  },
  {
    "slug": "tm-protect",
    "name": "TM Schutzschild",
    "category": "tms",
    "price": 5000,
    "effect": "tm:protect",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-normal.png",
    "description": ""
  },
  {
    "slug": "tm-rest",
    "name": "TM Erholung",
    "category": "tms",
    "price": 5000,
    "effect": "tm:rest",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-psychic.png",
    "description": ""
  },
  {
    "slug": "tm-substitute",
    "name": "TM Delegator",
    "category": "tms",
    "price": 5000,
    "effect": "tm:substitute",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-normal.png",
    "description": ""
  },
  {
    "slug": "tm-thunder-wave",
    "name": "TM Donnerwelle",
    "category": "tms",
    "price": 5000,
    "effect": "tm:thunder-wave",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-electric.png",
    "description": ""
  },
  {
    "slug": "tm-will-o-wisp",
    "name": "TM Irrlicht",
    "category": "tms",
    "price": 5000,
    "effect": "tm:will-o-wisp",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fire.png",
    "description": ""
  },
  {
    "slug": "tm-swords-dance",
    "name": "TM Schwerttanz",
    "category": "tms",
    "price": 5000,
    "effect": "tm:swords-dance",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-normal.png",
    "description": ""
  },
  {
    "slug": "tm-calm-mind",
    "name": "TM Gedankengut",
    "category": "tms",
    "price": 5000,
    "effect": "tm:calm-mind",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-psychic.png",
    "description": ""
  },
  {
    "slug": "tm-bulk-up",
    "name": "TM Protzer",
    "category": "tms",
    "price": 5000,
    "effect": "tm:bulk-up",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fighting.png",
    "description": ""
  },
  {
    "slug": "tm-toxic",
    "name": "TM Toxin",
    "category": "tms",
    "price": 5000,
    "effect": "tm:toxic",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-poison.png",
    "description": ""
  },
  {
    "slug": "tm-dazzling-gleam",
    "name": "TM Zauberschein",
    "category": "tms",
    "price": 10000,
    "effect": "tm:dazzling-gleam",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-fairy.png",
    "description": ""
  },
  {
    "slug": "fire-stone",
    "name": "Feuerstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/fire-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er schimmert in den Farben Orange und Gelb."
  },
  {
    "slug": "water-stone",
    "name": "Wasserstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/water-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er schimmert hellblau."
  },
  {
    "slug": "thunder-stone",
    "name": "Donnerstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/thunder-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er hat ein Blitzmuster."
  },
  {
    "slug": "leaf-stone",
    "name": "Blattstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/leaf-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er hat ein Blattmuster."
  },
  {
    "slug": "moon-stone",
    "name": "Mondstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/moon-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er ist dunkel wie die Nacht."
  },
  {
    "slug": "sun-stone",
    "name": "Sonnenstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sun-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er ist rot wie die Abendsonne."
  },
  {
    "slug": "shiny-stone",
    "name": "Leuchtstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/shiny-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er leuchtet hell."
  },
  {
    "slug": "dusk-stone",
    "name": "Finsterstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dusk-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er ist sehr düster."
  },
  {
    "slug": "dawn-stone",
    "name": "Funkelstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dawn-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er glitzert hübsch."
  },
  {
    "slug": "ice-stone",
    "name": "Eisstein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/ice-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er hat ein Schneeflockenmuster."
  },
  {
    "slug": "oval-stone",
    "name": "Ovaler Stein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/oval-stone.png",
    "description": "Dieser besondere Stein löst bei bestimmten Pokémon die Entwicklung aus. Er ist eiförmig."
  },
  {
    "slug": "metal-coat",
    "name": "Metallmantel",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/metal-coat.png",
    "description": "Ein Item zum Tragen. Eine spezielle Beschichtung aus Metall, die Attacken vom Typ Stahl verstärkt."
  },
  {
    "slug": "kings-rock",
    "name": "King-Stein",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/kings-rock.png",
    "description": "Ein Item zum Tragen. Trifft der Träger das Ziel mit einem Angriff, der Schaden verursacht, schreckt es eventuell zurück."
  },
  {
    "slug": "dragon-scale",
    "name": "Drachenschuppe",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dragon-scale.png",
    "description": "Eine dicke und starke Haut. Drachen-Pokémon tragen dieses Item eventuell bei sich."
  },
  {
    "slug": "up-grade",
    "name": "Upgrade",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/up-grade.png",
    "description": "Ein durchsichtiges Gerät. Es enthält alle möglichen Daten. Hergestellt von der Silph Company. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "protector",
    "name": "Schützer",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/protector.png",
    "description": "Ein schützendes Item. Steif und schwer. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "electirizer",
    "name": "Stromisierer",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/electirizer.png",
    "description": "Eine Schachtel mit elektrischer Energie. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "magmarizer",
    "name": "Magmaisierer",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/magmarizer.png",
    "description": "Eine Schachtel mit Magma-Energie. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "reaper-cloth",
    "name": "Düsterumhang",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/reaper-cloth.png",
    "description": "Ein Stoffumhang mit geistiger Energie. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "dubious-disc",
    "name": "Dubiosdisc",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dubious-disc.png",
    "description": "Ein durchsichtiges Gerät. Es enthält dubiose Daten. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "razor-claw",
    "name": "Scharfklaue",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/razor-claw.png",
    "description": "Ein Item zum Tragen. Die scharfe Klaue erhöht die Volltrefferquote des Trägers."
  },
  {
    "slug": "razor-fang",
    "name": "Scharfzahn",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/razor-fang.png",
    "description": "Ein Item zum Tragen. Trifft der Träger dieses spitzen und scharfen Zahnes das Ziel mit einem Angriff, der Schaden verursacht, schreckt es eventuell zurück."
  },
  {
    "slug": "deep-sea-tooth",
    "name": "Abysszahn",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/deep-sea-tooth.png",
    "description": "Ein Item, das von Perlu getragen werden kann. Es schimmert silbern und erhöht den Spezial-Angriff."
  },
  {
    "slug": "deep-sea-scale",
    "name": "Abyssschuppe",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/deep-sea-scale.png",
    "description": "Ein Item, das von Perlu getragen werden kann. Es schimmert pink und erhöht die Spezial-Verteidigung."
  },
  {
    "slug": "prism-scale",
    "name": "Schönschuppe",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/prism-scale.png",
    "description": "Diese sonderbare Schuppe löst bei einem bestimmten Pokémon die Entwicklung aus. Sie funkelt in den Farben des Regenbogens."
  },
  {
    "slug": "sachet",
    "name": "Duftbeutel",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sachet.png",
    "description": "Ein mit Parfüm gefüllter Beutel, der einen penetranten Duft verströmt. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "whipped-dream",
    "name": "Sahnehäubchen",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/whipped-dream.png",
    "description": "Ein lockeres, leicht süßliches Häubchen aus Schlagsahne. Das Lieblingsstück eines bestimmten Pokémon."
  },
  {
    "slug": "linking-cord",
    "name": "Verbindungsschnur",
    "category": "evolution",
    "price": 3000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/linking-cord.png",
    "description": "Diese Schnur verströmt eine mysteriöse Energie und verleiht ein seltsames Gefühl der Verbundenheit. Das Lieblingsstück bestimmter Pokémon."
  },
  {
    "slug": "venusaurite",
    "name": "Bisaflornit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:venusaur-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/venusaurite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Bisaflor getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "charizardite-x",
    "name": "Gluraknit X",
    "category": "mega",
    "price": 10000,
    "effect": "mega:charizard-mega-x",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/charizardite-x.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Glurak getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "charizardite-y",
    "name": "Gluraknit Y",
    "category": "mega",
    "price": 10000,
    "effect": "mega:charizard-mega-y",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/charizardite-y.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Glurak getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "blastoisinite",
    "name": "Turtoknit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:blastoise-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/blastoisinite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Turtok getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "beedrillite",
    "name": "Bibornit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:beedrill-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/beedrillite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Bibor getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "pidgeotite",
    "name": "Taubossnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:pidgeot-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/pidgeotite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Tauboss getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "alakazite",
    "name": "Simsalanit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:alakazam-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/alakazite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Simsala getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "slowbronite",
    "name": "Lahmusnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:slowbro-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/slowbronite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Lahmus getragen, kann es im Kampf eine Mega- Entwicklung durchführen. Wirkungslos bei Galar-Lahmus."
  },
  {
    "slug": "gengarite",
    "name": "Gengarnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:gengar-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/gengarite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Gengar getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "kangaskhanite",
    "name": "Kangamanit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:kangaskhan-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/kangaskhanite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Kangama getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "pinsirite",
    "name": "Pinsirnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:pinsir-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/pinsirite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Pinsir getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "gyaradosite",
    "name": "Garadosnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:gyarados-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/gyaradosite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Garados getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "aerodactylite",
    "name": "Aerodactylonit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:aerodactyl-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/aerodactylite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Aerodactyl getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "mewtwonite-x",
    "name": "Mewtunit X",
    "category": "mega",
    "price": 10000,
    "effect": "mega:mewtwo-mega-x",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/mewtwonite-x.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Mewtu getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "mewtwonite-y",
    "name": "Mewtunit Y",
    "category": "mega",
    "price": 10000,
    "effect": "mega:mewtwo-mega-y",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/mewtwonite-y.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Mewtu getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "ampharosite",
    "name": "Ampharosnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:ampharos-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/ampharosite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Ampharos getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "steelixite",
    "name": "Stahlosnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:steelix-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/steelixite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Stahlos getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "scizorite",
    "name": "Scheroxnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:scizor-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/scizorite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Scherox getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "heracronite",
    "name": "Skarabornit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:heracross-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/heracronite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Skaraborn getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "houndoominite",
    "name": "Hundemonit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:houndoom-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/houndoominite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Hundemon getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "tyranitarite",
    "name": "Despotarnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:tyranitar-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tyranitarite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Despotar getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "sceptilite",
    "name": "Gewaldronit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:sceptile-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sceptilite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Gewaldro getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "blazikenite",
    "name": "Lohgocknit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:blaziken-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/blazikenite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Lohgock getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "swampertite",
    "name": "Sumpexnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:swampert-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/swampertite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Sumpex getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "gardevoirite",
    "name": "Guardevoirnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:gardevoir-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/gardevoirite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Guardevoir getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "sablenite",
    "name": "Zobirisnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:sableye-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sablenite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Zobiris getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "mawilite",
    "name": "Flunkifernit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:mawile-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/mawilite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Flunkifer getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "aggronite",
    "name": "Stollossnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:aggron-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/aggronite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Stolloss getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "medichamite",
    "name": "Meditalisnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:medicham-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/medichamite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Meditalis getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "manectite",
    "name": "Voltensonit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:manectric-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/manectite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Voltenso getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "sharpedonite",
    "name": "Tohaidonit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:sharpedo-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sharpedonite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Tohaido getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "cameruptite",
    "name": "Cameruptnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:camerupt-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/cameruptite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Camerupt getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "altarianite",
    "name": "Altarianit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:altaria-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/altarianite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Altaria getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "banettite",
    "name": "Banetteonit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:banette-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/banettite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Banette getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "absolite",
    "name": "Absolnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:absol-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/absolite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Absol getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "glalitite",
    "name": "Firnontornit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:glalie-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/glalitite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Firnontor getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "salamencite",
    "name": "Brutalandanit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:salamence-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/salamencite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Brutalanda getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "metagrossite",
    "name": "Metagrossnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:metagross-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/metagrossite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Metagross getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "latiasite",
    "name": "Latiasnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:latias-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/latiasite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Latias getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "latiosite",
    "name": "Latiosnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:latios-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/latiosite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Latios getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "lopunnite",
    "name": "Schlapornit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:lopunny-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/lopunnite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Schlapor getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "garchompite",
    "name": "Knakracknit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:garchomp-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/garchompite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Knakrack getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "lucarionite",
    "name": "Lucarionit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:lucario-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/lucarionite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Lucario getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "abomasite",
    "name": "Rexblisarnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:abomasnow-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/abomasite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Rexblisar getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "galladite",
    "name": "Galagladinit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:gallade-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/galladite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Galagladi getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "audinite",
    "name": "Ohrdochnit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:audino-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/audinite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Ohrdoch getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "diancite",
    "name": "Diancienit",
    "category": "mega",
    "price": 10000,
    "effect": "mega:diancie-mega",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/diancite.png",
    "description": "Einer der mysteriösen Mega-Steine. Wird er von einem Diancie getragen, kann es im Kampf eine Mega-Entwicklung durchführen."
  },
  {
    "slug": "red-orb",
    "name": "Roter Edelstein",
    "category": "mega",
    "price": 10000,
    "effect": "mega:groudon-primal",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/red-orb.png",
    "description": "Ein rot schimmernder Stein, von dem in den Legenden der Hoenn-Region berichtet wird."
  },
  {
    "slug": "blue-orb",
    "name": "Blauer Edelstein",
    "category": "mega",
    "price": 10000,
    "effect": "mega:kyogre-primal",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/blue-orb.png",
    "description": "Ein blau schimmernder Stein, von dem in den Legenden der Hoenn-Region berichtet wird."
  },
  {
    "slug": "leftovers",
    "name": "Überreste",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/leftovers.png",
    "description": "Ein Item zum Tragen. Es füllt stetig KP auf."
  },
  {
    "slug": "life-orb",
    "name": "Leben-Orb",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/life-orb.png",
    "description": "Ein Item zum Tragen. Ein Orb, der Attacken verstärkt, aber den Träger bei jedem Angriff einige KP kostet."
  },
  {
    "slug": "choice-band",
    "name": "Wahlband",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/choice-band.png",
    "description": "Ein Item zum Tragen. Erhöht den Angriff, aber nur eine Attacke ist einsetzbar."
  },
  {
    "slug": "choice-specs",
    "name": "Wahlbrille",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/choice-specs.png",
    "description": "Ein Item zum Tragen. Diese Brille erhöht den Spezial-Angriff, aber nur eine Attacke ist einsetzbar."
  },
  {
    "slug": "choice-scarf",
    "name": "Wahlschal",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/choice-scarf.png",
    "description": "Ein Item zum Tragen. Dieser Schal erhöht die Initiative, aber nur eine Attacke ist einsetzbar."
  },
  {
    "slug": "focus-sash",
    "name": "Fokusgurt",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/focus-sash.png",
    "description": "Ein Item zum Tragen. Sorgt bei vollen KP des Trägers einmalig dafür, dass er nach einer eigentlich fatalen Attacke mit 1 KP im Kampf bleibt."
  },
  {
    "slug": "assault-vest",
    "name": "Offensivweste",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/assault-vest.png",
    "description": "Trägt ein Pokémon diese Weste, erhöht sich seine Spezial-Verteidigung, aber es kann keine Status-Attacken mehr einsetzen."
  },
  {
    "slug": "rocky-helmet",
    "name": "Beulenhelm",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/rocky-helmet.png",
    "description": "Ein Item zum Tragen. Fügt einem Angreifer Schaden zu, wenn dieser den Träger berührt."
  },
  {
    "slug": "eviolite",
    "name": "Evolith",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/eviolite.png",
    "description": "Ein mysteriöser Klumpen, der die Verteidigung und Spezial-Verteidigung von Pokémon erhöht, die sich noch entwickeln können."
  },
  {
    "slug": "black-sludge",
    "name": "Giftschleim",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/black-sludge.png",
    "description": "Ein Item zum Tragen. Es füllt die KP von Gift-Pokémon stetig auf. Anderen Pokémon fügt es Schaden zu."
  },
  {
    "slug": "expert-belt",
    "name": "Expertengurt",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/expert-belt.png",
    "description": "Ein Item zum Tragen. Dieser alte schwarze Gürtel verstärkt sehr effektive Attacken ein wenig."
  },
  {
    "slug": "sitrus-berry",
    "name": "Tsitrubeere",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/sitrus-berry.png",
    "description": "Als getragenes Item füllt diese Beere die KP des Pokémon ein wenig auf."
  },
  {
    "slug": "lum-berry",
    "name": "Prunusbeere",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/lum-berry.png",
    "description": "Als getragenes Item behebt diese Beere alle Statusprobleme des Pokémon."
  },
  {
    "slug": "oran-berry",
    "name": "Sinelbeere",
    "category": "held",
    "price": 5000,
    "effect": "",
    "enabled": true,
    "spriteUrl": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/oran-berry.png",
    "description": "Als getragenes Item füllt diese Beere die KP des Pokémon um 10 Punkte auf."
  }
];
