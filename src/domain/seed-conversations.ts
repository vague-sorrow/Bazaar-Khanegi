import type {
  Account,
  Card,
  ChatEvent,
  Listing,
  Maker,
  RequestValues,
  Thread,
} from "./types.ts";
import { optionKeys, reviewRequest } from "./request.ts";

const samples = [
  {
    listingId: "L41",
    messages: [
      "سلام، برای دورهمی دوازده نفریم. از این کوکی دارچینی دو بسته کافیه؟",
      "سلام، هر بسته شش‌تاست. با دو بسته به هر نفر یکی می‌رسه.",
      "ممنون، پس برای کنار چای همون دو بسته رو در نظر می‌گیرم.",
    ],
  },
  {
    listingId: "L57",
    messages: [
      "اون کادر کوچیک روی جلد زیتونی برای نوشتن اسمه؟",
      "بله، یه پنجره‌ست برای اسم صاحب دفتر. خود جلد هم ۲۱ در ۱۵ سانته.",
      "چه خوب! می‌خوام هدیه بدم، بذار اول اندازهٔ دفترش رو بپرسم.",
    ],
  },
  {
    listingId: "L43",
    messages: [
      "برای پنجشنبه می‌خوام کوکی وانیلی بگیرم. از کی باید هماهنگ کنم؟ می‌تونم حضوری بیام؟",
      "یه روز برای پخت زمان می‌خوام. بله، حضوری هم می‌شه. چه ساعتی تبریز هستید؟",
    ],
  },
  {
    listingId: "L58",
    messages: [
      "سلام، این جلد سبز چطوری روی کتاب می‌مونه؟ باید بچسبونمش؟",
      "سلام، نه، دو طرفش تا می‌خوره. جلد جلو و پشت کتاب می‌ره توی همون تاها.",
      "عالیه. اون سه روزی که نوشتید تا رسیدن بسته‌ست یا تا آماده شدنش؟",
      "سه روز برای ساختشه. از ساری پست می‌کنم، زمان رسیدن بسته جداست.",
    ],
  },
];

type Source = {
  accounts: readonly Account[];
  listings: readonly Listing[];
  deleted: readonly { id: string }[];
  threads: readonly Thread[];
  events: readonly ChatEvent[];
  conversationSeedVersion?: number;
};

export function conversationSeed(d: Source) {
  const threads: Thread[] = [],
    events: ChatEvent[] = [],
    views: { owner: Account["id"]; seq: number }[] = [];
  const rows = { threads, events, views };
  if (d.conversationSeedVersion) return rows;
  if (
    !d.accounts.some((a) => a.id === "A10" && a.makerId === "M11") ||
    !d.accounts.some((a) => a.id === "A11" && a.makerId === "M15")
  )
    return rows;

  for (const [day, { listingId, messages }] of samples.entries()) {
    const l = d.listings.find((x) => x.id === listingId);
    const seller = listingId === "L41" || listingId === "L43" ? "A10" : "A11";
    const buyerId = seller === "A10" ? "A11" : "A10";
    const id = "sample-chat-" + listingId;
    if (
      !l ||
      l.version !== 1 ||
      l.status !== "active" ||
      l.makerId !== (seller === "A10" ? "M11" : "M15") ||
      d.deleted.some((x) => x.id === listingId) ||
      d.threads.some(
        (t) =>
          t.id === id || (t.buyerId === buyerId && t.listingId === listingId),
      )
    )
      continue;
    threads.push({
      id,
      buyerId,
      listingId,
      makerId: l.makerId,
      title: l.title,
    });
    for (const [i, text] of messages.entries()) {
      const author = i % 2 ? seller : buyerId,
        seq = d.events.length + events.length + 1;
      const time = new Date(
        Date.UTC(2026, 9, 10 + day, 11 + day, [3, 11, 15, 28][i]),
      ).toISOString();
      events.push({ threadId: id, seq, author, time, text, type: "message" });
      if (day < 2 || i < messages.length - 1)
        views.push({ owner: author === seller ? buyerId : seller, seq });
    }
  }
  return rows;
}

// Seed just two open demo requests, only in the original untouched sample threads.
// A separate persisted marker lets existing conversation-seeded installations upgrade once.
type RequestSource = Source & {
  makers: readonly Maker[];
  cards: readonly Card[];
  requestSeedVersion?: number;
};
export function requestSeed(d: RequestSource) {
  const cards: Card[] = [],
    events: ChatEvent[] = [];
  const openRequests: { requestId: string; listingId: string }[] = [];
  if (d.requestSeedVersion) return { cards, events, openRequests };
  const demoRequests = [
    {
      listingId: "L41",
      buyerId: "A11",
      sellerId: "A10",
      makerId: "M11",
      quantity: "۲",
      delivery: "local",
      note: "برای دورهمی دوازده‌نفره؛ لطفاً زمان آماده‌شدن بسته‌ها را اطلاع بدهید.",
    },
    {
      listingId: "L57",
      buyerId: "A10",
      sellerId: "A11",
      makerId: "M15",
      quantity: "۱",
      delivery: "post",
      note: "برای هدیه می‌خواهم؛ لطفاً اندازهٔ نهایی و زمان ارسال را هماهنگ کنیم.",
    },
  ] as const;
  for (const [i, sample] of demoRequests.entries()) {
    const listing = d.listings.find((l) => l.id === sample.listingId);
    const buyer = d.accounts.find((a) => a.id === sample.buyerId);
    const seller = d.accounts.find(
      (a) => a.id === sample.sellerId && a.makerId === sample.makerId,
    );
    const maker = d.makers.find((m) => m.id === sample.makerId);
    const thread = d.threads.find(
      (t) => t.id === "sample-chat-" + sample.listingId,
    );
    const original = samples.find((s) => s.listingId === sample.listingId);
    if (
      !listing ||
      !buyer ||
      !seller ||
      !maker ||
      !thread ||
      !original ||
      listing.status !== "active" ||
      listing.version !== 1 ||
      listing.makerId !== sample.makerId ||
      d.deleted.some((l) => l.id === listing.id) ||
      buyer.makerId === maker.id ||
      thread.buyerId !== buyer.id ||
      thread.listingId !== listing.id ||
      thread.makerId !== maker.id ||
      d.cards.some(
        (c) =>
          c.threadId === thread.id || c.id === "sample-request-" + listing.id,
      )
    )
      continue;
    const prior = d.events.filter((e) => e.threadId === thread.id);
    if (
      prior.length !== original.messages.length ||
      prior.some(
        (e, idx) =>
          e.type !== "message" ||
          e.requestId !== undefined ||
          e.text !== original.messages[idx] ||
          e.author !== (idx % 2 ? seller.id : buyer.id),
      )
    )
      continue;
    const options: Record<string, string> = {};
    for (const k of optionKeys)
      if (listing.attrs[k]?.length) options[k] = listing.attrs[k]![0];
    const values: RequestValues = {
      quantity: sample.quantity,
      delivery: sample.delivery,
      options,
      date: "",
      personal: "",
      note: sample.note,
    };
    const time = new Date(Date.UTC(2026, 9, 14 + i, 11, 35)).toISOString();
    const { errors, total } = reviewRequest(listing, values, new Date(time));
    if (Object.keys(errors).length) continue;
    const id = "sample-request-" + listing.id,
      { title, unit, supply, prep, price, makerId } = listing;
    cards.push({
      id,
      threadId: thread.id,
      version: 1,
      status: "pending",
      time,
      snapshot: {
        ...values,
        title,
        unit,
        supply,
        prep,
        price,
        makerId,
        total,
        buyer: buyer.displayName,
        buyerId: buyer.id,
        maker: maker.name,
        listingId: listing.id,
      },
    });
    openRequests.push({ requestId: id, listingId: listing.id });
    events.push({
      seq: d.events.length + events.length + 1,
      threadId: thread.id,
      author: buyer.id,
      time,
      type: "request",
      requestId: id,
      text: "درخواست سفارش",
    });
  }
  return { cards, events, openRequests };
}
