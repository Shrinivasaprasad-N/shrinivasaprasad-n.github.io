import { useEffect, useState } from 'react';
import { Check, Mail, MailOpen, Trash2 } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import type { ContactMessage } from '../../types';

export function MessagesTab({
  onChanged,
  notify,
}: {
  onChanged: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.listMessages();
      setMessages(res.messages);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRead = async (msg: ContactMessage) => {
    try {
      await api.toggleMessageRead(msg.id, !msg.isRead);
      await load();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update message.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this contact message?')) return;
    try {
      await api.deleteMessage(id);
      await load();
      onChanged();
      notify('success', 'Message deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete message.');
    }
  };

  if (loading) return <p className="text-sm text-navy/60">Loading contact messages...</p>;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-navy">Contact Inbox</h2>
        <p className="text-sm text-navy/65">All submissions sent through your portfolio contact form.</p>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/25 bg-white p-10 text-center text-sm text-navy/65">
          No contact messages received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-5 ${
                m.isRead ? 'border-sandal-border bg-white' : 'border-orange-accent bg-orange-soft/20'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {!m.isRead && (
                      <span className="rounded-full bg-orange-accent px-2 py-0.5 font-mono text-[10px] font-bold text-navy-deep">
                        New
                      </span>
                    )}
                    <h3 className="font-display text-base font-bold text-navy">{m.subject}</h3>
                  </div>
                  <p className="mt-1 text-xs text-navy/70">
                    From <span className="font-semibold text-navy">{m.name}</span> &lt;{m.email}&gt; · {formatDate(m.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-sandal-cream hover:bg-navy-soft"
                  >
                    <Mail className="h-3.5 w-3.5 text-orange-accent" /> Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleRead(m)}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-orange-accent"
                  >
                    {m.isRead ? <MailOpen className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    {m.isRead ? 'Mark Unread' : 'Mark Read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                    aria-label="Delete message"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap rounded-xl bg-sandal-cream/70 p-4 text-sm leading-relaxed text-navy/85">
                {m.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
