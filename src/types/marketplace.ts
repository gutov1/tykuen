export type ListingKind = 'product' | 'service';

export type DealType = 'sell' | 'barter' | 'free';

export type PriceType = 'fixed' | 'negotiable' | 'offer' | 'free';

export type ListingStatus = 'active' | 'sold';

export type ReportReason = 'prohibited' | 'fraud' | 'spam' | 'wrong_info' | 'offensive' | 'other';

export interface Profile {
  id: string;
  full_name: string;
  settlement: string;
  created_at: string;
  updated_at: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  storage_path: string;
  public_url: string;
  position: number;
  created_at: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  kind: ListingKind;
  title: string;
  category: string;
  description: string;
  settlement: string;
  district: string | null;
  deal_types: DealType[];
  price_type: PriceType;
  price: number | null;
  barter_target: string | null;
  service_terms: string | null;
  status: ListingStatus;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
  images: ListingImage[];
  owner: Profile | null;
}

export interface ListingFilters {
  query: string;
  kind: 'all' | ListingKind;
  category: string;
  settlement: string;
  dealType: 'all' | DealType;
  minPrice: string;
  maxPrice: string;
}

export interface ListingPayload {
  kind: ListingKind;
  title: string;
  category: string;
  description: string;
  settlement: string;
  district: string | null;
  deal_types: DealType[];
  price_type: PriceType;
  price: number | null;
  barter_target: string | null;
  service_terms: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface ListingSummary {
  id: string;
  title: string;
  kind: ListingKind;
  price_type: PriceType;
  price: number | null;
  deal_types: DealType[];
  status: ListingStatus;
  settlement: string;
  images: ListingImage[];
}

export interface Conversation {
  id: string;
  listing_id: string | null;
  initiator_id: string;
  recipient_id: string;
  created_at: string;
  updated_at: string;
  listing: ListingSummary | null;
  peer: Profile | null;
  lastMessage: Message | null;
  unreadCount: number;
}

export interface PublishQuota {
  canPublish: boolean;
  nextAvailableAt: string | null;
  dailyCount: number;
  maxDailyCount: number;
  activeCount: number;
  maxActiveCount: number;
}

export type AppView =
  'feed' | 'listing' | 'create' | 'edit' | 'favorites' | 'messages' | 'profile' | 'seller';
