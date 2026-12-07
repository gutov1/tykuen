import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { AppIcon } from '../../components/Icons';
import {
  extractErrorMessage,
  formatListingPrice,
  formatMessageTime,
  isSafeHttpUrl,
} from '../../lib/format';
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  sendMessage,
  subscribeToConversationMessages,
} from '../../services/chatService';
import type { Conversation, Message, Profile } from '../../types/marketplace';

interface MessagesPageProps {
  userId: string;
  initialConversationId: string | null;
  onBack: () => void;
  onOpenListingById: (listingId: string) => void;
  onOpenSeller: (seller: Profile) => void;
  onUnreadChanged: () => void;
}

const QUICK_EMOJIS = ['👋', '😊', '👍', '🤝', '🙌', '📍', '✨', '❤️'];

export function MessagesPage({
  userId,
  initialConversationId,
  onBack,
  onOpenListingById,
  onOpenSeller,
  onUnreadChanged,
}: MessagesPageProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadList = useCallback(async () => {
    try {
      const list = await fetchConversations(userId);
      setConversations(list);
      setActiveId((prev) => {
        if (initialConversationId && list.some((c) => c.id === initialConversationId)) {
          return initialConversationId;
        }
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось загрузить диалоги.'));
    } finally {
      setLoadingList(false);
    }
  }, [initialConversationId, userId]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (initialConversationId) {
      setActiveId(initialConversationId);
    }
  }, [initialConversationId]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }

    let active = true;
    setLoadingThread(true);
    setError('');

    fetchMessages(activeId)
      .then(async (rows) => {
        if (!active) return;
        setMessages(rows);
        const hasUnreadIncoming = rows.some((m) => m.sender_id !== userId && m.read_at === null);
        if (hasUnreadIncoming) {
          await markConversationRead(activeId, userId);
          onUnreadChanged();
          setConversations((prev) =>
            prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c)),
          );
        }
      })
      .catch((caught) => {
        if (active) setError(extractErrorMessage(caught, 'Не удалось загрузить сообщения.'));
      })
      .finally(() => {
        if (active) setLoadingThread(false);
      });

    const unsubscribe = subscribeToConversationMessages(
      activeId,
      (inserted) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === inserted.id)) return prev;
          return [...prev, inserted];
        });
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, lastMessage: inserted } : c)),
        );
        if (inserted.sender_id !== userId) {
          void markConversationRead(activeId, userId).then(() => onUnreadChanged());
        }
      },
      (updated) => {
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [activeId, onUnreadChanged, userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeId]);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  async function submitDraft() {
    if (!activeId || sending) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    setError('');
    try {
      const created = await sendMessage(activeId, userId, trimmed);
      setDraft('');
      setEmojiOpen(false);
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeId ? { ...c, lastMessage: created, updated_at: created.created_at } : c,
        ),
      );
      onUnreadChanged();
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось отправить сообщение.'));
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitDraft();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitDraft();
    }
  }

  return (
    <section className="subpage chat-page">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onBack}>
          <AppIcon name="arrowLeft" size={14} />
          <span>К ленте</span>
        </button>
      </div>

      <div className="subpage-header">
        <div>
          <div className="eyebrow">ОБЩЕНИЕ НАПРЯМУЮ</div>
          <h1>Сообщения</h1>
        </div>
      </div>

      {loadingList ? (
        <div className="state-card">Загружаем ваши чаты…</div>
      ) : conversations.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            <AppIcon name="message" size={30} />
          </span>
          <h3>Сообщений пока нет</h3>
          <p>Открой любое объявление и нажми «Написать владельцу», чтобы договориться о встрече.</p>
          <button type="button" onClick={onBack}>
            Смотреть объявления
          </button>
        </div>
      ) : (
        <div className={activeId ? 'chat-layout has-active' : 'chat-layout'}>
          <aside className="chat-sidebar" aria-label="Список диалогов">
            {conversations.map((conv) => {
              const peerName = conv.peer?.full_name ?? 'Сосед';
              const isSelected = conv.id === activeId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  className={isSelected ? 'chat-thread-item active' : 'chat-thread-item'}
                  onClick={() => setActiveId(conv.id)}
                >
                  <div className="chat-avatar" aria-hidden="true">
                    {peerName.slice(0, 1).toLocaleUpperCase('ru')}
                  </div>
                  <div className="chat-thread-body">
                    <div className="chat-thread-top">
                      <strong>{peerName}</strong>
                      {conv.lastMessage && (
                        <span>{formatMessageTime(conv.lastMessage.created_at)}</span>
                      )}
                    </div>
                    {conv.listing && (
                      <div className="chat-thread-listing">
                        {conv.listing.title}
                        {conv.listing.status === 'sold' ? ' · Продано' : ''}
                      </div>
                    )}
                    <div className="chat-thread-preview">
                      <span>{conv.lastMessage?.body ?? 'Начните переписку…'}</span>
                      {conv.unreadCount > 0 && <em className="unread-dot">{conv.unreadCount}</em>}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          <div className="chat-window">
            {activeConversation ? (
              <>
                <header className="chat-window-head">
                  <button
                    className="chat-mobile-back"
                    type="button"
                    onClick={() => setActiveId(null)}
                  >
                    <AppIcon name="arrowLeft" size={13} />
                    <span>Чаты</span>
                  </button>
                  <div className="chat-head-peer">
                    <strong>{activeConversation.peer?.full_name ?? 'Пользователь'}</strong>
                    {activeConversation.peer && (
                      <span className="inline-icon-text">
                        <AppIcon name="pin" size={12} />
                        <span>{activeConversation.peer.settlement}</span>
                      </span>
                    )}
                  </div>
                  {activeConversation.peer && (
                    <button
                      className="btn-ghost"
                      type="button"
                      onClick={() => {
                        if (activeConversation.peer) onOpenSeller(activeConversation.peer);
                      }}
                    >
                      Профиль
                    </button>
                  )}
                </header>

                {activeConversation.listing && (
                  <button
                    type="button"
                    className="chat-pinned-listing"
                    onClick={() => {
                      if (activeConversation.listing) {
                        onOpenListingById(activeConversation.listing.id);
                      }
                    }}
                  >
                    {activeConversation.listing.images[0] &&
                    isSafeHttpUrl(activeConversation.listing.images[0].public_url) ? (
                      <img src={activeConversation.listing.images[0].public_url} alt="" />
                    ) : (
                      <span className="chat-pinned-icon" aria-hidden="true">
                        <AppIcon
                          name={
                            activeConversation.listing.kind === 'service' ? 'sparkles' : 'package'
                          }
                          size={18}
                        />
                      </span>
                    )}
                    <div>
                      <strong>{activeConversation.listing.title}</strong>
                      <span>
                        {formatListingPrice(activeConversation.listing)}
                        {activeConversation.listing.status === 'sold' ? ' · Продано' : ''}
                      </span>
                    </div>
                    <span className="chat-pinned-arrow" aria-hidden="true">
                      <AppIcon name="arrowUpRight" size={15} />
                    </span>
                  </button>
                )}

                <div className="chat-messages" aria-live="polite">
                  {loadingThread ? (
                    <div className="chat-empty-thread">Загружаем сообщения…</div>
                  ) : messages.length === 0 ? (
                    <div className="chat-empty-thread">
                      Напишите первым — договоритесь о времени и месте встречи.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const mine = msg.sender_id === userId;
                      return (
                        <div
                          key={msg.id}
                          className={mine ? 'chat-bubble-row mine' : 'chat-bubble-row'}
                        >
                          <div className={mine ? 'chat-bubble mine' : 'chat-bubble'}>
                            <p>{msg.body}</p>
                            <div className="chat-bubble-meta">
                              <span>{formatMessageTime(msg.created_at)}</span>
                              {mine && (
                                <span
                                  className={msg.read_at ? 'read-check read' : 'read-check'}
                                  title={msg.read_at ? 'Прочитано' : 'Отправлено'}
                                >
                                  {msg.read_at ? '✓✓' : '✓'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {error && (
                  <p className="inline-notice error chat-error" role="alert">
                    {error}
                  </p>
                )}

                <form className="chat-composer" onSubmit={handleFormSubmit}>
                  {emojiOpen && (
                    <div className="emoji-popover" role="group" aria-label="Быстрые эмодзи">
                      {QUICK_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className="emoji-toggle"
                    aria-label="Добавить эмодзи"
                    aria-expanded={emojiOpen}
                    onClick={() => setEmojiOpen((prev) => !prev)}
                  >
                    <AppIcon name="smile" size={18} />
                  </button>
                  <textarea
                    rows={1}
                    maxLength={2000}
                    placeholder="Напишите сообщение…"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleKeyDown}
                  />
                  <button
                    className="chat-send-btn"
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Отправить сообщение"
                  >
                    {sending ? (
                      <AppIcon name="loader" size={16} className="icon-spin" />
                    ) : (
                      <AppIcon name="arrowUpRight" size={17} />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="chat-empty-thread">Выбери диалог слева, чтобы открыть переписку.</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
