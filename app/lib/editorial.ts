// Editorial art direction for the home page: which product photograph appears where.
// Handles come from the Shopify catalog (Branvas import); `image` is the index into the
// product's images. Change a handle or index here to swap a picture.

export type EditorialPick = { handle: string; image: number };

export const HERO_PANELS: {
  pick: EditorialPick;
  line: string;
  link: { label: string; to: string };
}[] = [
  {
    pick: { handle: "celestial-pearl-stars-necklace-1382", image: 3 },
    line: "Gold-tone pieces and baroque pearls, made to be worn every day.",
    link: { label: "Shop the collection", to: "/collections/all" },
  },
  {
    pick: { handle: "golden-hour-layers-necklace-9068", image: 1 },
    line: "Seven fine chains that catch the last light of the day.",
    link: { label: "Golden Hour Layers Necklace", to: "/products/golden-hour-layers-necklace-9068" },
  },
  {
    pick: { handle: "luminous-pearl-drop-earrings-4364", image: 3 },
    line: "Pearls with soft, uneven shapes. No two are quite alike.",
    link: { label: "Luminous Pearl Drop Earrings", to: "/products/luminous-pearl-drop-earrings-4364" },
  },
];

export const ABOUT_PICK: EditorialPick = { handle: "luna-pearl-arc-necklace-5840", image: 5 };
export const ABOUT_FIGURE: EditorialPick = { handle: "stardust-pearl-drop-earrings-5701", image: 4 };

export const MATERIALS: { name: string; handles: string[] }[] = [
  {
    name: "Pearl",
    handles: [
      "celestial-pearl-stars-necklace-1382",
      "pearl-glow-drop-earrings-3235",
      "baroque-pearl-layered-bracelet-5495",
      "baroque-pearl-crown-ring-5890",
    ],
  },
  {
    name: "Gold",
    handles: [
      "golden-hour-layers-necklace-9068",
      "lattice-dreams-hoops-6325",
      "golden-rope-sculpture-ring-3594",
      "golden-crescent-layer-set-2707",
    ],
  },
  {
    name: "Stone",
    handles: [
      "heritage-agate-studs-4386",
      "mystic-pearl-pendant-9253",
      "starlit-pearl-dreams-ring-9562",
    ],
  },
];

export function materialOf(title: string): string {
  if (/agate|dewdrop|starlit|crystal/i.test(title)) return "Stone";
  if (/pearl/i.test(title)) return "Pearl";
  return "Gold";
}

export const CATEGORY_ORDER = ["Necklaces", "Earrings", "Rings", "Bracelets"] as const;

/** Photographs of the pieces as worn, for the moving filmstrip. */
export const FILMSTRIP: EditorialPick[] = [
  { handle: "golden-hour-layers-necklace-9068", image: 2 },
  { handle: "pearl-whisper-bracelet-4870", image: 1 },
  { handle: "starlit-pearl-dreams-ring-9562", image: 3 },
  { handle: "lattice-dreams-hoops-6325", image: 5 },
  { handle: "golden-arc-necklace-4181", image: 2 },
  { handle: "bloom-pearl-studs-6867", image: 2 },
  { handle: "mystic-pearl-pendant-9253", image: 2 },
  { handle: "baroque-pearl-crown-ring-5890", image: 4 },
  { handle: "golden-crescent-layer-set-2707", image: 1 },
  { handle: "pearl-glow-drop-earrings-3235", image: 4 },
  { handle: "golden-pearl-chain-bracelet-3683", image: 4 },
  { handle: "stardust-pearl-drop-earrings-5701", image: 4 },
];
