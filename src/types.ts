export interface ProductCardData {
  id: number;
  slug: string;
  title: string;
  platform: string;
  region: string;
  category: string;
  productType: string;
  imageUrl: string | null;
  artTheme: string;
  artAccent: string;
  msrpCents: number;
  lowestPriceCents: number;
  discountPct: number;
  cashbackPct: number;
  cashbackCents: number;
  offerCount: number;
  lowestOfferId: number;
  soldCount: number;
  ratingAvg: number;
  ratingCount: number;
  isDeal: boolean;
  isBestSeller: boolean;
  isGiftCard: boolean;
}

export interface ProductOffer {
  id: number;
  sellerName: string;
  sellerRating: number;
  completedOrders: number;
  priceCents: number;
  stockQty: number;
  isInstant: boolean;
}

export interface ProductDetailData extends ProductCardData {
  publisher: string;
  releaseYear: number;
  summary: string;
  description: string;
  activationSteps: string[];
  systemRequirements: string;
  offers: ProductOffer[];
  related: ProductCardData[];
}

export interface HomepageBlockDescriptor {
  id: number;
  blockKey: string;
  blockType: string;
  title: string;
  subtitle: string;
  endpoint: string;
  viewAllLabel: string;
  viewAllQuery: string;
  sortOrder: number;
}

export interface BannerItem {
  id: number;
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaTarget: string;
  secondaryLabel: string;
  secondaryTarget: string;
  imageUrl: string;
  accentLabel: string;
}

export interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  itemCount: number;
  queryParam: string;
  queryValue: string;
  paletteFrom: string;
  paletteTo: string;
  iconKey: string;
}

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  productSlug: string;
  productTitle: string;
  platform: string;
  region: string;
  imageUrl: string | null;
  artTheme: string;
  artAccent: string;
  offerId: number;
  sellerName: string;
  unitPriceCents: number;
  msrpCents: number;
  cashbackPct: number;
  stockQty: number;
  quantity: number;
  lineTotalCents: number;
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
  serviceFeeCents: number;
  cashbackCents: number;
  totalCents: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productTitle: string;
  platform: string;
  region: string;
  sellerName: string;
  unitPriceCents: number;
  quantity: number;
  licenseKeys: string[];
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  buyerEmail: string;
  paymentMethod: string;
  paymentReference: string;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  cashbackCents: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export interface SearchFacets {
  platforms: string[];
  regions: string[];
  categories: string[];
}

export interface SearchResponse {
  items: ProductCardData[];
  total: number;
  facets: SearchFacets;
}
