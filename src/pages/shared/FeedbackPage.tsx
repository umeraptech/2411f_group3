import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageSquarePlus, Star, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { FeedbackItem, FeedbackStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { StatusText } from '../../components/StatusText';

export function FeedbackPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'organizer';

  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Submission form
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'feedback' | 'bug' | 'support'>('feedback');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin respond modal
  const [replyTarget, setReplyTarget] = useState<FeedbackItem | null>(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [replyStatus, setReplyStatus] = useState<FeedbackStatus>('resolved');
  const [saving, setSaving] = useState(false);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ feedback: FeedbackItem[] }>('/api/feedback');
      setItems(res.feedback);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load feedback.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ subject, category, rating, message }),
      });
      toast.success('Feedback submitted.');
      setSubject('');
      setMessage('');
      setRating(5);
      await loadFeedback();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/api/feedback/${replyTarget._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ adminResponse, status: replyStatus }),
      });
      toast.success('Support ticket updated.');
      setReplyTarget(null);
      await loadFeedback();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to update ticket.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1933]">Feedback & Support</h1>
        <p className="mt-1 text-sm text-slate-600">
          {isStaff
            ? 'Review attendee and exhibitor feedback, respond to issues, and update support ticket statuses.'
            : 'Rate your experience, report technical issues, or contact event administrators.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Submit Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-violet-700" />
            <h2 className="font-display text-base font-bold text-slate-900">Submit Feedback or Request</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="feedback">General Feedback</option>
              <option value="support">Support Request</option>
              <option value="bug">Report an Issue</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Experience Rating</label>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="rounded p-1 hover:bg-slate-50"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 font-mono text-xs text-slate-500 tabular-nums">{rating} / 5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Details</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your feedback or issue..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-violet-700 py-2.5 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        {/* Tickets List */}
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              No feedback or support requests recorded yet.
            </div>
          ) : (
            items.map((item) => (
              <div key={item._id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 capitalize">
                      {item.category} · {item.userName} ({item.userRole}) · Rating {item.rating}/5
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                      {item.subject}
                    </h3>
                  </div>
                  <StatusText status={item.status} />
                </div>

                <p className="text-sm text-slate-600">{item.message}</p>

                {item.adminResponse && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    <span className="font-semibold text-[#0B1933]">Admin Response: </span>
                    {item.adminResponse}
                  </div>
                )}

                {isStaff && (
                  <div className="flex justify-end border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTarget(item);
                        setAdminResponse(item.adminResponse || '');
                        setReplyStatus(item.status);
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Respond & Update Status
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Admin Respond Modal */}
      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">Respond to Ticket</h2>
              <button type="button" onClick={() => setReplyTarget(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdminRespond} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Ticket Status</label>
                <select
                  value={replyStatus}
                  onChange={(e) => setReplyStatus(e.target.value as FeedbackStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Administrator Response</label>
                <textarea
                  rows={4}
                  required
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#0B1933] px-4 py-2 text-xs font-semibold text-white"
                >
                  {saving ? 'Saving...' : 'Save Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
