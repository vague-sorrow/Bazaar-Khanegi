import type { LocalAccountId, LocalAuthRequest } from "./local-auth.ts";
export type AccountId = "A01" | "A02" | "A03" | "A10" | "A11" | LocalAccountId;
export type Account = {
  id: AccountId;
  displayName: string;
  photo?: string;
  version?: number;
  makerId?: string;
};
export type Maker = {
  id: string;
  name: string;
  city: string;
  bio: string;
  photo?: string;
};
export type Unit =
  "piece" | "pack" | "serving" | "pair" | "g" | "kg" | "l" | "ml";
export type Price =
  | { kind: "fixed" | "from"; amount: number }
  | { kind: "negotiable"; amount?: never };
export type CategorySchema = {
  id: string;
  title: string;
  children: Record<string, string>;
  required: string[];
  one: string[];
  optional: string[];
  units: Unit[];
  filters: string[];
};
export type Attributes = {
  ingredients?: string;
  storage?: string;
  usage?: string;
  maintenance?: string;
  warning?: string;
  design?: string;
  material?: string;
  workType?: string;
  species?: string;
  readyDate?: string;
  weight?: { value: number; unit: "g" | "kg" };
  volume?: { value: number; unit: "ml" | "l" };
  servings?: number;
  count?: number;
  shelf?: number;
  dimensions?: Partial<Record<"length" | "width" | "height", number>>;
  color?: string[];
  flavor?: string[];
  scent?: string[];
  size?: string[];
  light?: "low" | "direct" | "indirect";
  age?: [number, number];
  smallParts?: boolean;
  allergens?:
    { status: "unknown" | "none" } | { status: "present"; names: string[] };
};
export type Listing = {
  id: string;
  makerId: string;
  version: number;
  status: "active" | "unavailable";
  publishedAt: string;
  title: string;
  description: string;
  leaf: string;
  attrs: Attributes;
  gift: boolean;
  city: string;
  delivery: ("local" | "post" | "pickup")[];
  supply: "ready" | "custom";
  prep: null | { value: number; unit: "day" | "hour" };
  personalization?: string;
  price: Price;
  unit: Unit;
  photos: (string | number)[];
};
export type Draft = {
  id: string;
  owner: AccountId;
  listingId?: string;
  baseListingVersion?: number;
  draftVersion: number;
  step: 1 | 2 | 3;
  fields: Record<string, string>;
  photos: Listing["photos"];
  savedAt?: string;
  makerPhoto?: string;
};
export type Catalog = { listings: Listing[]; makers: Maker[] };
export type RequestValues = {
  quantity: string;
  delivery: Listing["delivery"][number];
  options: Record<string, string>;
  personal: string;
  note: string;
  date: string;
};
export type Snapshot = RequestValues &
  Pick<Listing, "title" | "unit" | "price" | "supply" | "prep" | "makerId"> & {
    buyerId: AccountId;
    listingId: string;
    buyer: string;
    maker: string;
    total: number | null;
  };
export type Decision = "coordination" | "accepted" | "rejected" | "cancelled";
export type Card = {
  id: string;
  threadId: string;
  version: number;
  time: string;
  status: "pending" | Decision;
  snapshot: Snapshot;
};
export type ChatAction =
  | {
      type: "decision";
      id: string;
      version: number;
      to: Decision;
      text: string;
    }
  | ({ type: "request"; id: string; version: number } & RequestValues)
  | {
      type: "message";
      id: string;
      thread?: boolean;
      text: string;
      requestId?: string;
    };
export type ChatEvent = {
  seq: number;
  threadId: string;
  author: AccountId;
  time: string;
  type: "message" | "request" | "decision";
  from?: Card["status"];
  to?: Decision;
  text: string;
  requestId?: string;
};
export type Action =
  | ChatAction
  | {
      type: "profile";
      id: AccountId;
      version: number;
      displayName: string;
      photo?: string;
      business?: Omit<Maker, "id">;
    }
  | { type: "status"; id: string; version: number; status: Listing["status"] }
  | { type: "discard"; id: string; version: number }
  | {
      type: "delete";
      id: string;
      version: number;
      draftId: string;
      draftVersion: number;
    }
  | {
      type: "publish";
      id: string;
      version: number;
      base: number;
      first: boolean;
    }
  | { type: "login"; id: AccountId }
  | { type: "save"; id: string; on: boolean };
export type Pending = { operationId: string; action: Action };
export type Tombstone = {
  id: string;
  makerId: string;
  status: "deleted";
  version: number;
  deletedAt: string;
};
export type Thread = {
  id: string;
  buyerId: AccountId;
  makerId: string;
  listingId: string;
  title: string;
};
export type MarketState = Catalog & {
  confirmedOrders: Record<string, number>;
  threads: Thread[];
  cards: Card[];
  events: ChatEvent[];
  unread: number[];
  buyers: Account[];
  deleted: Tombstone[];
  account?: Account;
  saved: string[];
  choices: Omit<Account, "photo">[];
  blocked: string[];
  blobs: Map<string, Blob>;
  chatResults: {
    operationId: string;
    result: string;
    target: string;
    kind: ChatAction["type"];
  }[];
  unseen: { operationId: string; result: string; target: string }[];
  drafts: Draft[];
  pending: Pending[];
};
export interface MarketplaceStore {
  authenticate(request: LocalAuthRequest): Promise<LocalAccountId>;
  markSeen(thread: string, seq: number[]): Promise<void>;
  edit(id: string): Promise<Draft>;
  observe(id: string): Promise<void>;
  saveDraft(draft: Draft, blobs?: Map<string, Blob>): Promise<Draft>;
  read(): Promise<MarketState>;
  mutate(
    operationId: string,
    action: Action,
    files?: Map<string, Blob>,
  ): Promise<string>;
  cancel(operationId: string): Promise<void>;
  logout(): void;
  close(): void;
}
