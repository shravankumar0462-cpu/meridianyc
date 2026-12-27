import { useEffect, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import {
  createPostReply,
  deletePostReply,
  subscribePostReplies,
  type CommunityReply,
} from '../lib/arenaDb';
import { formatRelativeTime } from '../utils/arena';

interface Props {
  postId: string;
  isAuthenticated: boolean;
  currentUserId?: string | null;
  authorName: string;
  authorHandle: string;
  onSignIn: () => Promise<void> | void;
}

export function PostRepliesThread({
  postId,
  isAuthenticated,
  currentUserId,
  authorName,
  authorHandle,
  onSignIn,
}: Props) {
  const [replies, setReplies] = useState<CommunityReply[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribePostReplies(postId, setReplies);
    return unsub;
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    if (!isAuthenticated || !currentUserId) {
      await onSignIn();
      return;
    }
    const clean = draft.trim();
    if (!clean) return;
    setBusy(true);
    try {
      await createPostReply({
        postId,
        uid: currentUserId,
        authorName,
        authorHandle,
        body: clean,
      });
      setDraft('');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Could not send reply.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-3 border-t border-[#E5E7EB] space-y-3">
      {replies.length === 0 ? (
        <p className="text-[11px] text-[#6B7280]">No replies yet. Start the discussion below.</p>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {replies.map((reply) => (
            <div
              key={reply.id}
              className="rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] px-3 py-2 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="font-semibold text-[#111318] truncate">
                  {reply.authorName}{' '}
                  <span className="font-mono font-normal text-[#6B7280]">{reply.authorHandle}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[#6B7280]">
                    {formatRelativeTime(reply.createdAtMs)}
                  </span>
                  {currentUserId && reply.authorId === currentUserId && (
                    <button
                      type="button"
                      onClick={() => void deletePostReply(postId, reply.id)}
                      aria-label="Delete reply"
                      className="text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[#4B5563] leading-relaxed">{reply.body}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isAuthenticated ? 'Write a reply...' : 'Sign in to join the conversation...'}
          maxLength={600}
          className="flex-1 h-8 px-2.5 rounded-lg border border-[#E5E7EB] text-xs outline-none focus:border-[#F26522]"
        />
        <button
          type="submit"
          disabled={busy}
          className="h-8 px-3 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
          Reply
        </button>
      </form>
      {errMsg && <p className="text-[11px] text-red-700">{errMsg}</p>}
    </div>
  );
}
