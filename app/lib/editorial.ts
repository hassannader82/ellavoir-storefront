// Art direction for the home page: which product photograph appears where.
// Handles come from the Shopify catalog (Branvas import); `image` is the index into the
// product's images. Change a handle or index here to swap a picture.

export type EditorialPick = { handle: string; image: number };

export const HERO_SLIDES: EditorialPick[] = [
  { handle: "celestial-pearl-stars-necklace-1382", image: 3 },
  { handle: "golden-hour-layers-necklace-9068", image: 1 },
  { handle: "luminous-pearl-drop-earrings-4364", image: 3 },
  { handle: "lattice-dreams-hoops-6325", image: 5 },
];

export const CATEGORY_TILES: { label: string; to: string; pick: EditorialPick }[] = [
  { label: "Necklaces", to: "/collections/necklaces", pick: { handle: "golden-crescent-layer-set-2707", image: 1 } },
  { label: "Earrings", to: "/collections/earrings", pick: { handle: "pearl-glow-drop-earrings-3235", image: 4 } },
  { label: "Rings", to: "/collections/rings", pick: { handle: "starlit-pearl-dreams-ring-9562", image: 5 } },
  { label: "Bracelets", to: "/collections/bracelets", pick: { handle: "golden-pearl-chain-bracelet-3683", image: 2 } },
];

export const EDIT = {
  title: "The Golden Hour edit",
  text: "Fine gold chains and crescents that layer without effort, chosen to be worn together from morning to evening.",
  pick: { handle: "golden-hour-layers-necklace-9068", image: 2 } as EditorialPick,
  handles: [
    "golden-hour-layers-necklace-9068",
    "golden-crescent-layer-set-2707",
    "golden-arc-necklace-4181",
  ],
};

export const HOUSE_PICKS: { left: EditorialPick; right: EditorialPick } = {
  left: { handle: "luna-pearl-arc-necklace-5840", image: 5 },
  right: { handle: "stardust-pearl-drop-earrings-5701", image: 4 },
};

/** Photographs of the pieces as worn, for the moving filmstrip. */
export const FILMSTRIP: EditorialPick[] = [
  { handle: "golden-hour-layers-necklace-9068", image: 2 },
  { handle: "pearl-whisper-bracelet-4870", image: 1 },
  { handle: "starlit-pearl-dreams-ring-9562", image: 3 },
  { handle: "lattice-dreams-hoops-6325", image: 4 },
  { handle: "golden-arc-necklace-4181", image: 2 },
  { handle: "bloom-pearl-studs-6867", image: 2 },
  { handle: "mystic-pearl-pendant-9253", image: 2 },
  { handle: "baroque-pearl-crown-ring-5890", image: 4 },
  { handle: "golden-crescent-layer-set-2707", image: 2 },
  { handle: "pearl-glow-drop-earrings-3235", image: 4 },
  { handle: "golden-pearl-chain-bracelet-3683", image: 4 },
  { handle: "stardust-pearl-drop-earrings-5701", image: 3 },
];

export const CATEGORY_ORDER = ["Necklaces", "Earrings", "Rings", "Bracelets"] as const;
