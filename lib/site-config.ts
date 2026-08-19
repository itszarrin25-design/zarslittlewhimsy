export const siteConfig = {
  name: "Zar’s Little Whimsy",
  email: "zarslittlewhimsy@gmail.com",
  instagram: "@zarslittlewhimsy",
  instagramUrl: "https://instagram.com/zarslittlewhimsy",
  facebook: "Zar’s Little Whimsy",
  delivery: { insideDhaka: 70, outsideDhaka: 120 },
  stickerProgram: {
    defaultCardSize: 6,
    rules: { base: 1, quantity3Plus: 2, quantity5Plus: 3, subtotal600Plus: 3 },
    completionCopy: "Complete your current sticker card to receive a free little whimsy.",
  },
  timelines: {
    availableDelivery: "2–4 days",
    preorderMaking: "10–14 days",
    customMaking: "10–14 days",
  },
  customProductTypes: [
    { id: "keychain", label: "Keychain", enabled: true },
    { id: "phone-charm", label: "Phone Charm", enabled: true },
    { id: "trinket-tray", label: "Trinket Tray", enabled: false },
    { id: "desk-calendar", label: "Desk Calendar", enabled: false },
    { id: "crochet", label: "Crochet", enabled: false },
  ],
} as const;
