import { supabase } from '../lib/supabase';
import type {
  Conversation,
  ListingImage,
  ListingSummary,
  Message,
  Profile,
} from '../types/marketplace';

interface RawConversationRow {
  id: string;
  listing_id: string | null;
  initiator_id: string;
  recipient_id: string;
  created_at: string;
  updated_at: string;
  listings?: {
    id: string;
    title: string;
    kind: ListingSummary['kind'];
    price_type: ListingSummary['price_type'];
    price: number | null;
    deal_types: ListingSummary['deal_types'];
    status: ListingSummary['status'];
    settlement: string;
    listing_images?: ListingImage[] | null;
  } | null;
  initiator?: Profile | Profile[] | null;
  recipient?: Profile | Profile[] | null;
}

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase не настроен. Заполните .env.local.');
  }
  return supabase;
}

function pickProfile(raw: Profile | Profile[] | null | undefined): Profile | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

export async function getOrCreateConversation(
  recipientId: string,
  listingId?: string | null,
): Promise<string> {
  const client = assertClient();
  const { data, error } = await client.rpc('get_or_create_conversation', {
    p_recipient_id: recipientId,
    p_listing_id: listingId ?? null,
  });

  if (error) throw error;
  if (!data) throw new Error('Не удалось создать диалог.');
  return String(data);
}

export async function fetchConversations(currentUserId: string): Promise<Conversation[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('conversations')
    .select(
      `
      id, listing_id, initiator_id, recipient_id, created_at, updated_at,
      listings!conversations_listing_id_fkey (
        id, title, kind, price_type, price, deal_types, status, settlement,
        listing_images (id, listing_id, storage_path, public_url, position, created_at)
      ),
      initiator:profiles!conversations_initiator_id_fkey (id, full_name, settlement, created_at, updated_at),
      recipient:profiles!conversations_recipient_id_fkey (id, full_name, settlement, created_at, updated_at)
    `,
    )
    .or(`initiator_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
    .order('updated_at', { ascending: false });

  if (error) throw error;

  const rows = (data as unknown as RawConversationRow[] | null) ?? [];
  if (rows.length === 0) return [];

  const conversationIds = rows.map((row) => row.id);
  const { data: messagesData, error: messagesError } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .in('conversation_id', conversationIds)
    .order('created_at', { ascending: false });

  if (messagesError) throw messagesError;

  const lastMessageByConv = new Map<string, Message>();
  const unreadByConv = new Map<string, number>();

  for (const rawMsg of (messagesData as Message[] | null) ?? []) {
    if (!lastMessageByConv.has(rawMsg.conversation_id)) {
      lastMessageByConv.set(rawMsg.conversation_id, rawMsg);
    }
    if (rawMsg.sender_id !== currentUserId && rawMsg.read_at === null) {
      unreadByConv.set(rawMsg.conversation_id, (unreadByConv.get(rawMsg.conversation_id) ?? 0) + 1);
    }
  }

  return rows.map((row) => {
    const initiator = pickProfile(row.initiator);
    const recipient = pickProfile(row.recipient);
    const peer = row.initiator_id === currentUserId ? recipient : initiator;

    const listing: ListingSummary | null = row.listings
      ? {
          id: row.listings.id,
          title: row.listings.title,
          kind: row.listings.kind,
          price_type: row.listings.price_type,
          price: row.listings.price,
          deal_types: row.listings.deal_types,
          status: row.listings.status,
          settlement: row.listings.settlement,
          images: [...(row.listings.listing_images ?? [])].sort((a, b) => a.position - b.position),
        }
      : null;

    return {
      id: row.id,
      listing_id: row.listing_id,
      initiator_id: row.initiator_id,
      recipient_id: row.recipient_id,
      created_at: row.created_at,
      updated_at: row.updated_at,
      listing,
      peer,
      lastMessage: lastMessageByConv.get(row.id) ?? null,
      unreadCount: unreadByConv.get(row.id) ?? 0,
    };
  });
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data as Message[] | null) ?? [];
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
): Promise<Message> {
  const client = assertClient();
  const trimmed = body.trim();
  if (!trimmed) {
    throw new Error('Введите текст сообщения.');
  }

  const { data, error } = await client
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: trimmed,
    })
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .single();

  if (error) throw error;
  return data as Message;
}

export async function markConversationRead(
  conversationId: string,
  currentUserId: string,
): Promise<void> {
  if (!supabase) return;
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from('messages')
    .update({ read_at: nowIso })
    .eq('conversation_id', conversationId)
    .neq('sender_id', currentUserId)
    .is('read_at', null);

  if (error) throw error;
}

export function subscribeToConversationMessages(
  conversationId: string,
  onInsert: (message: Message) => void,
  onUpdate: (message: Message) => void,
): () => void {
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`chat-messages-${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        onInsert(payload.new as Message);
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        onUpdate(payload.new as Message);
      },
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export function subscribeToUserInbox(userId: string, onChange: () => void): () => void {
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`inbox-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => onChange())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () =>
      onChange(),
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
