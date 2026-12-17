import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, MailOpen, Plus, Reply, Send, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { DirectoryContact, Message } from '../../types';
import { useAuth } from '../../context/AuthContext';

export function MessagesPage() {
  const { user, refreshNotifications } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<DirectoryContact[]>([]);
  const [box, setBox] = useState<'inbox' | 'sent'>('inbox');
  const [selected, setSelected] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);

  // Compose modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [recipientId, setRecipientId] = useState('');
  const [type, setType] = useState<'direct' | 'inquiry' | 'appointment'>('direct');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [msgRes, dirRes] = await Promise.all([
        apiRequest<{ messages: Message[] }>('/api/messages'),
        apiRequest<{ contacts: DirectoryContact[] }>('/api/auth/contacts'),
      ]);
      setMessages(msgRes.messages);
      setContacts(dirRes.contacts);
      if (dirRes.contacts.length > 0 && !recipientId) {
        setRecipientId(dirRes.contacts[0]._id);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [recipientId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = messages.filter((m) =>
    box === 'inbox' ? m.recipientId === user?._id : m.senderId === user?._id
  );

  const openMessage = async (msg: Message) => {
    setSelected(msg);
    if (msg.recipientId === user?._id && !msg.read) {
      try {
        await apiRequest(`/api/messages/${msg._id}/read`, { method: 'PATCH' });
        setMessages((prev) => prev.map((m) => (m._id === msg._id ? { ...m, read: true } : m)));
        await refreshNotifications();
      } catch {
        // ignore
      }
    }
  };

  const openReply = (msg: Message) => {
    const targetId = msg.senderId === user?._id ? msg.recipientId : msg.senderId;
    setRecipientId(targetId);
    setSubject(msg.subject.startsWith('Re:') ? msg.subject : `Re: ${msg.subject}`);
    setType('direct');
    setBody('');
    setComposeOpen(true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          recipientId,
          subject,
          body,
          type,
          requestedDate: type === 'appointment' ? requestedDate : null,
        }),
      });
      toast.success('Message delivered.');
      setComposeOpen(false);
      setSubject('');
      setBody('');
      setRequestedDate('');
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Messages & Inquiries</h1>
          <p className="mt-1 text-sm text-slate-600">
            Direct communication between organizers, exhibitors, and event attendees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>New Message</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Thread List */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
          <div className="flex border-b border-slate-200 p-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setBox('inbox');
                setSelected(null);
              }}
              className={`flex-1 rounded-md py-2 text-xs font-semibold ${
                box === 'inbox' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Inbox
            </button>
            <button
              type="button"
              onClick={() => {
                setBox('sent');
                setSelected(null);
              }}
              className={`flex-1 rounded-md py-2 text-xs font-semibold ${
                box === 'sent' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Sent
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading messages...</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No messages in {box}.</div>
            ) : (
              filtered.map((m) => (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => openMessage(m)}
                  className={`block w-full px-4 py-3.5 text-left transition-colors hover:bg-slate-50 ${
                    selected?._id === m._id ? 'bg-violet-50/60' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!m.read && box === 'inbox' ? (
                        <Mail className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                      ) : (
                        <MailOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {box === 'inbox' ? m.senderName : `To: ${m.recipientName}`}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {m.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-medium text-slate-800">{m.subject}</div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">{m.body}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message Detail */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-medium text-violet-700 capitalize">
                    {selected.type}
                    {selected.requestedDate ? ` · Requested: ${selected.requestedDate}` : ''}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#0B1933]">
                    {selected.subject}
                  </h2>
                  <div className="mt-1 text-xs text-slate-500">
                    From <span className="font-semibold text-slate-800">{selected.senderName}</span> ({selected.senderRole}) →{' '}
                    <span className="font-semibold text-slate-800">{selected.recipientName}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openReply(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Reply className="h-3.5 w-3.5" />
                  <span>Reply</span>
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selected.body}</p>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-center text-xs text-slate-500">
              Select a message thread to read or compose a new inquiry.
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">Compose Message</h2>
              <button type="button" onClick={() => setComposeOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSend} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Recipient</label>
                <select
                  required
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {contacts.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} — {c.role}{c.companyName ? ` (${c.companyName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="direct">Direct Message</option>
                    <option value="inquiry">Organizer / Booth Inquiry</option>
                    <option value="appointment">Appointment Request</option>
                  </select>
                </div>
                {type === 'appointment' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Requested Date/Time</label>
                    <input
                      type="text"
                      value={requestedDate}
                      onChange={(e) => setRequestedDate(e.target.value)}
                      placeholder="2027-03-14 15:00"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Message</label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
