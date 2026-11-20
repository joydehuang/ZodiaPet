export const PORTRAIT_PRODUCTS = {
  hd: {
    title: "Pet Portrait — HD Pack",
    priceCents: 990,
    credits: 15,
    currency: "USD",
    imageCount: 3,
    print: null,
    productIdEnv: "CREEM_PORTRAIT_HD_PRODUCT_ID",
  },
  print: {
    title: "Pet Portrait — Print Pack",
    priceCents: 2990,
    credits: 45,
    currency: "USD",
    imageCount: 3,
    print: { width: 2400, height: 3000, dpi: 300 },
    productIdEnv: "CREEM_PORTRAIT_PRINT_PRODUCT_ID",
  },
} as const;

export type PortraitProduct = keyof typeof PORTRAIT_PRODUCTS;
