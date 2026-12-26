import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { AlertCircle, ArrowUp, Gem, Loader2, RotateCcw, Sparkles, Square, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '@/lib/constants';
import { cn, formatPrice } from '@/lib/utils';

interface ProductSuggestion {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  shortDescription: string;
  thumbnailUrl: string | null;
  url: string;
}

interface SearchProductsOutput {
  ok?: boolean;
  count?: number;
  products?: ProductSuggestion[];
}

interface StockCheckOutput {
  ok?: boolean;
  name?: string;
  sku?: string;
  price?: number;
  availableQuantity?: number;
  inStock?: boolean;
  lowStock?: boolean;
  url?: string;
  error?: string;
}

const STARTER_PROMPTS = [
  'Pearl necklaces under ৳1,500',
  'Shipping fee to Dhaka?',
  'Cute gifts for kids',
  'Which payment methods work?',
];

const TOOL_STATUS_LABELS: Record<string, string> = {
  searchProducts: 'Searching catalog…',
  checkProductStock: 'Checking stock…',
  getShippingAndPayments: 'Checking delivery & payments…',
  getStoreFaqs: 'Looking up store policies…',
};

const chatTransport = new DefaultChatTransport({ api: '/api/chat' });

function parseFriendlyError(err: Error | undefined): string | null {
  if (!err) return null;
  const raw = err.message || '';
  try {
    const parsed = JSON.parse(raw) as { error?: unknown };
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error;
    }
  } catch {
    // Not JSON; fall through to friendly checks.
  }
  const lower = raw.toLowerCase();
  if (
    lower.includes('ai_gateway_api_key') ||
    lower.includes('not configured') ||
    lower.includes('503')
  ) {
    return 'The Shopping Assistant needs AI Gateway configured on the server before replying.';
  }
  if (lower.includes('404') || lower.includes('not found')) {
    return 'The /api/chat endpoint is available when running on Vercel (or `vercel dev`).';
  }
  return 'Could not reach the Shopping Assistant right now. Please try again shortly.';
}

export function ShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { messages, sendMessage, status, stop, error, setMessages, clearError } = useChat({
    transport: chatTransport,
  });

  const isBusy = status === 'submitted' || status === 'streaming';
  const errorMessage = parseFriendlyError(error);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, isBusy]);

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    if (error) clearError();
    void sendMessage({ text: trimmed });
    setDraft('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitText(draft);
  };

  const handleReset = () => {
    if (isBusy) stop();
    clearError();
    setMessages([]);
    setDraft('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {open ? (
        <section
          role="dialog"
          aria-label="Aesthetic Accessory Shopping Assistant"
          className="flex h-[min(560px,calc(100dvh-2rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-bright text-on-surface shadow-[0_20px_50px_-20px_rgba(92,43,62,0.35)]"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/75 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-headline text-title-md text-on-surface">
                  Shopping Assistant
                </p>
                <p className="truncate font-label text-[11px] text-on-surface-variant">
                  {BRAND.name} · Live Catalog &amp; Help
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Shopping Assistant"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex flex-1 flex-col gap-3 overflow-y-auto bg-surface p-4"
          >
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
                  <Gem className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-headline text-title-lg text-on-surface">
                    How can I help today?
                  </p>
                  <p className="max-w-[260px] font-body text-body-md text-on-surface-variant">
                    Ask in English or Bangla about products, stock, prices in ৳, or Bangladesh
                    delivery.
                  </p>
                </div>
                <div className="flex w-full flex-wrap justify-center gap-2 pt-1">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitText(prompt)}
                      className="cursor-pointer rounded-full border border-outline-variant bg-surface-bright px-3 py-1.5 font-label text-label-sm text-on-surface transition-colors hover:border-primary hover:bg-primary-container/50 hover:text-primary"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <div
                    key={message.id}
                    className={cn('flex flex-col gap-2', isUser ? 'items-end' : 'items-start')}
                  >
                    {message.parts.map((part, idx) => {
                      if (part.type === 'text') {
                        if (!part.text.trim()) return null;
                        return (
                          <div
                            key={`${message.id}-text-${idx}`}
                            className={cn(
                              'max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 font-body text-body-md leading-relaxed',
                              isUser
                                ? 'rounded-br-md bg-primary text-on-primary'
                                : 'rounded-bl-md border border-outline-variant bg-surface-bright text-on-surface'
                            )}
                          >
                            {part.text}
                          </div>
                        );
                      }

                      if (part.type.startsWith('tool-')) {
                        const toolName = part.type.slice(5);
                        const callPart = part as {
                          type: string;
                          toolCallId?: string;
                          state?: string;
                          output?: unknown;
                          errorText?: string;
                        };
                        const key = callPart.toolCallId ?? `${message.id}-${idx}`;

                        if (
                          callPart.state === 'input-streaming' ||
                          callPart.state === 'input-available'
                        ) {
                          return (
                            <div
                              key={key}
                              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-bright px-3 py-1 font-label text-[11px] text-on-surface-variant"
                            >
                              <Loader2 className="h-3 w-3 animate-spin text-primary" />
                              <span>{TOOL_STATUS_LABELS[toolName] ?? 'Checking…'}</span>
                            </div>
                          );
                        }

                        if (callPart.state === 'output-error') {
                          return (
                            <div
                              key={key}
                              className="rounded-xl border border-error/30 bg-error-container px-3 py-2 font-label text-label-sm text-on-error-container"
                            >
                              {callPart.errorText || 'Tool lookup failed.'}
                            </div>
                          );
                        }

                        if (
                          callPart.state === 'output-available' &&
                          toolName === 'searchProducts'
                        ) {
                          const out = callPart.output as SearchProductsOutput | undefined;
                          const items = out?.products ?? [];
                          if (items.length === 0) return null;
                          return (
                            <div key={key} className="grid w-full grid-cols-1 gap-2">
                              {items.map((prod) => (
                                <Link
                                  key={prod.id}
                                  to={prod.url}
                                  onClick={() => setOpen(false)}
                                  className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-bright p-2 transition-colors hover:border-primary/60"
                                >
                                  {prod.thumbnailUrl ? (
                                    <img
                                      src={prod.thumbnailUrl}
                                      alt={prod.name}
                                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-primary">
                                      <Gem className="h-5 w-5" strokeWidth={1.5} />
                                    </span>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-title text-label-lg text-on-surface">
                                      {prod.name}
                                    </p>
                                    <p className="font-mono text-label-sm font-medium text-primary tabular-nums">
                                      {formatPrice(prod.price)}
                                    </p>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          );
                        }

                        if (
                          callPart.state === 'output-available' &&
                          toolName === 'checkProductStock'
                        ) {
                          const stock = callPart.output as StockCheckOutput | undefined;
                          if (!stock?.ok || !stock.name) return null;
                          return (
                            <div
                              key={key}
                              className="flex w-full items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface-bright px-3 py-2 font-label text-label-sm"
                            >
                              <span className="truncate text-on-surface">{stock.name}</span>
                              <span
                                className={cn(
                                  'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                                  stock.inStock
                                    ? stock.lowStock
                                      ? 'bg-warning-container text-on-surface'
                                      : 'bg-success-container text-success'
                                    : 'bg-error-container text-error'
                                )}
                              >
                                {stock.inStock
                                  ? `${stock.availableQuantity ?? 0} in stock`
                                  : 'Out of stock'}
                              </span>
                            </div>
                          );
                        }
                      }

                      return null;
                    })}
                  </div>
                );
              })
            )}

            {status === 'submitted' && (
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-bright px-3 py-1.5 font-label text-label-sm text-on-surface-variant">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                <span>Thinking…</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-container px-3 py-2.5 font-label text-label-sm text-on-error-container"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-outline-variant bg-surface-bright p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about jewelry, stock, shipping…"
              aria-label="Message the Shopping Assistant"
              disabled={isBusy}
              className="h-10 min-w-0 flex-1 rounded-full border border-outline-variant bg-surface px-4 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none disabled:opacity-60"
            />
            {isBusy ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Stop response"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-container-low text-error transition-colors hover:bg-error-container"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Shopping Assistant"
          className="group inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-primary/25 bg-primary px-4 font-label text-label-md font-medium text-on-primary shadow-[0_12px_28px_-10px_rgba(157,60,96,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-10px_rgba(157,60,96,0.65)]"
        >
          <Sparkles
            className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Ask Stylist</span>
        </button>
      )}
    </div>
  );
}
