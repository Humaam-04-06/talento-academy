import { MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import { ChatWorkspace } from '@/components/ai/ChatWorkspace';
import { Button } from '@/components/ui/Button';

export function PublicFaqWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="mb-3 w-[min(100vw-2.5rem,24rem)] overflow-hidden rounded-[28px] border border-line bg-charcoal shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime">Academy FAQ</p>
              <p className="text-sm text-muted">Ask about public academy information</p>
            </div>
            <Button variant="icon" icon={<X className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Close chat
            </Button>
          </div>
          <ChatWorkspace
            compact
            storageKey="talento.chat.public-faq.v2"
            title="Academy FAQ"
            description="Ask about published academy information."
            endpoint="/api/ai/public-faq"
            placeholder="How do I apply for a published course?"
            minLength={4}
            getReply={(data) => (typeof data.answer === 'string' ? data.answer : 'That information is not published yet.')}
          />
        </div>
      ) : null}
      <button
        type="button"
        className="grid h-14 w-14 place-items-center rounded-full bg-lime text-matte shadow-[0_12px_30px_rgba(200,255,0,0.25)]"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close academy chat' : 'Open academy chat'}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </div>
  );
}
