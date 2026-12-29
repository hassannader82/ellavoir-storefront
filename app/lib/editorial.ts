// Art direction for the home page: which product photograph appears where.
// Handles come from the Shopify catalog (Branvas import); `image` is the index into the
// product's images. Change a handle or index here to swap a picture.

export type EditorialPick = { handle: string; image: number };

export const HERO_SLIDES: EditorialPick[] = [
  { handle: "starlight-pearl-necklace", image: 3 },
  { handle: "golden-hour-layered-necklace", image: 1 },
  { handle: "moonlight-pearl-drops", image: 3 },
  { handle: "lace-gold-hoops", image: 5 },
];

export const CATEGORY_TILES: { label: string; to: string; pick: EditorialPick }[] = [
  { label: "Necklaces", to: "/collections/necklaces", pick: { handle: "crescent-layered-set", image: 1 } },
  { label: "Earrings", to: "/collections/earrings", pick: { handle: "lumiere-baroque-drops", image: 4 } },
  { label: "Rings", to: "/collections/rings", pick: { handle: "etoile-pearl-ring", image: 5 } },
  { label: "Bracelets", to: "/collections/bracelets", pick: { handle: "belle-pearl-bracelet", image: 2 } },
];

export const EDIT = {
  title: "The Golden Hour edit",
  text: "Fine gold chains and crescents that layer without effort, chosen to be worn together from morning to evening.",
  pick: { handle: "golden-hour-layered-necklace", image: 2 } as EditorialPick,
  handles: [
    "golden-hour-layered-necklace",
    "crescent-layered-set",
    "soleil-arc-necklace",
  ],
};

export const HOUSE_PICKS: { left: EditorialPick; right: EditorialPick } = {
  left: { handle: "lune-pearl-necklace", image: 5 },
  right: { handle: "stardust-pearl-drops", image: 4 },
};

/** Photographs of the pieces as worn, for the moving filmstrip. */
export const FILMSTRIP: EditorialPick[] = [
  { handle: "golden-hour-layered-necklace", image: 2 },
  { handle: "whisper-pearl-bracelet", image: 1 },
  { handle: "etoile-pearl-ring", image: 3 },
  { handle: "lace-gold-hoops", image: 4 },
  { handle: "soleil-arc-necklace", image: 2 },
  { handle: "fleur-pearl-studs", image: 2 },
  { handle: "dewdrop-pendant", image: 2 },
  { handle: "crown-pearl-ring", image: 4 },
  { handle: "crescent-layered-set", image: 2 },
  { handle: "lumiere-baroque-drops", image: 4 },
  { handle: "belle-pearl-bracelet", image: 4 },
  { handle: "stardust-pearl-drops", image: 3 },
];

export const CATEGORY_ORDER = ["Necklaces", "Earrings", "Rings", "Bracelets"] as const;
