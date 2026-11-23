import React, { useState } from 'react';
import { Copy, Link as LinkIcon, MessageCircle, Heart } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import {
  PREFIXES,
  type Prefix,
  WEDDING,
  buildDisplayName,
  buildGreeting,
  buildInviteLink,
  buildInviteMessage,
} from './config';

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / non-secure (http) contexts
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

const inputClass =
  'w-full px-4 py-3 rounded-lg border border-brand-beige/60 focus:ring-2 focus:ring-brand-beige focus:border-transparent outline-none transition-all bg-white font-sans text-stone-800';

export function AdminPage() {
  const [prefix, setPrefix] = useState<Prefix>('Mr.');
  const [guestName, setGuestName] = useState('');
  const [generated, setGenerated] = useState<{ displayName: string; link: string; message: string } | null>(null);

  const handleGenerate = (e?: React.FormEvent) => {
    e?.preventDefault();
    const displayName = buildDisplayName(prefix, guestName);
    if (!displayName) {
      toast.error('Please enter a guest name.');
      return;
    }
    const link = buildInviteLink(window.location.origin, displayName);
    setGenerated({ displayName, link, message: buildInviteMessage(displayName, link) });
  };

  // Editing the inputs invalidates the previous link so a stale one is never copied
  const updatePrefix = (value: Prefix) => {
    setPrefix(value);
    setGenerated(null);
  };
  const updateName = (value: string) => {
    setGuestName(value);
    setGenerated(null);
  };

  const handleCopy = async (text: string, label: string) => {
    if (await copyText(text)) toast.success(`${label} copied!`);
    else toast.error('Could not copy — please copy it manually.');
  };

  const previewName = buildDisplayName(prefix, guestName);

  return (
    <div className="min-h-screen bg-brand-ivory py-12 px-4 sm:px-6 font-sans text-stone-800 flex items-start sm:items-center justify-center">
      <Toaster position="top-center" richColors />
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-[0_8px_30px_rgba(176,137,104,0.15)] overflow-hidden border border-brand-beige/50">
        <div className="h-1.5 bg-gradient-to-r from-brand-champagne via-brand-gold to-brand-champagne" />
        <div className="px-6 py-8 sm:px-10">
          <div className="text-center mb-8">
            <Heart className="w-5 h-5 mx-auto mb-3 text-brand-beige-deep fill-brand-beige/30" />
            <h1 className="text-4xl font-display mb-1 text-stone-800">
              {WEDDING.groom.name} &amp; {WEDDING.bride.name}
            </h1>
            <p className="text-stone-500 text-xs uppercase tracking-[0.25em]">Invitation Link Generator</p>
          </div>

          <form onSubmit={handleGenerate} className="space-y-5">
            <div>
              <label htmlFor="prefix" className="block text-sm font-medium text-stone-700 mb-1">
                Select Prefix
              </label>
              <select
                id="prefix"
                value={prefix}
                onChange={(e) => updatePrefix(e.target.value as Prefix)}
                className={inputClass}
              >
                {PREFIXES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="guestName" className="block text-sm font-medium text-stone-700 mb-1">
                Guest Name
              </label>
              <input
                type="text"
                id="guestName"
                value={guestName}
                onChange={(e) => updateName(e.target.value)}
                placeholder="e.g. Sanjaya"
                autoComplete="off"
                className={inputClass}
              />
              {previewName && !generated && (
                <p className="mt-2 text-xs text-stone-500">
                  Will appear as: <span className="font-semibold">{previewName}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!guestName.trim()}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-beige-deep text-white text-sm tracking-[0.2em] uppercase shadow-lg hover:bg-stone-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LinkIcon className="w-4 h-4" />
              Generate Link
            </button>
          </form>

          {generated && (
            <div className="mt-8 space-y-4">
              <div className="p-4 bg-brand-ivory rounded-xl border border-brand-beige/50">
                <p className="text-xs uppercase tracking-[0.15em] text-stone-500 font-semibold mb-2">Generated Link</p>
                <a
                  href={generated.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block break-all text-sm text-brand-beige-deep underline underline-offset-2"
                >
                  {generated.link}
                </a>
                <p className="mt-3 text-sm text-stone-600">
                  On the invitation: <em>“We cordially invite <strong>{generated.displayName}</strong> to celebrate our special day with us.”</em>
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-brand-beige/50">
                <p className="text-xs uppercase tracking-[0.15em] text-stone-500 font-semibold mb-2">
                  Message Preview — {buildGreeting(generated.displayName)}
                </p>
                <pre className="whitespace-pre-wrap break-words font-sans text-sm text-stone-700 leading-relaxed max-h-72 overflow-y-auto">
                  {generated.message}
                </pre>
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && handleCopy(generated.link, 'Link')}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-full border border-brand-beige-deep text-brand-beige-deep text-xs tracking-[0.15em] uppercase hover:bg-brand-champagne transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Copy className="w-4 h-4" />
              Copy Link Only
            </button>
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && handleCopy(generated.message, 'Message')}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-stone-800 text-white text-xs tracking-[0.15em] uppercase hover:bg-stone-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <MessageCircle className="w-4 h-4" />
              Copy Full Message
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
