import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  addChatMessage,
  ALLOWED_EMOJIS,
  clearAllChatMessages,
  deleteChatMessage,
  listChatMessages,
  setChatMessagePinned,
  toggleChatReaction,
} from '@/lib/community-chat-store';
import { requireAuth, verifyRequestCallerDetailed } from '@/lib/auth-utils';
import { getSiteConfig } from '@/lib/site-config';
import { logAdminAudit } from '@/lib/admin-audit';
import { moderateCommunityMessage } from '@/lib/community-moderation';

export const dynamic = 'force-dynamic';

const ALLOWED_GIF_HOSTS = [
  'media.giphy.com',
  'i.giphy.com',
  'media0.giphy.com',
  'media1.giphy.com',
  'media2.giphy.com',
  'media3.giphy.com',
  'media4.giphy.com',
  'media.tenor.com',
  'c.tenor.com',
  'media1.tenor.com',
];

function isSafeGifUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    return (
      ALLOWED_GIF_HOSTS.includes(host) ||
      path.endsWith('.gif') ||
      path.endsWith('.webp')
    );
  } catch {
    return false;
  }
}

const PostMessageSchema = z
  .object({
    text: z.string().trim().max(500, 'Max 500 characters per message').optional().default(''),
    gifUrl: z
      .string()
      .trim()
      .max(600)
      .refine((v) => v === '' || isSafeGifUrl(v), 'Only safe https:// GIF URLs (Giphy/Tenor/.gif) are allowed')
      .optional()
      .nullable(),
    replyToId: z.string().max(100).optional().nullable(),
    userAvatar: z
      .string()
      .max(500)
      .refine((v) => v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/'), 'Invalid avatar URL')
      .optional()
      .nullable(),
  })
  .refine((d) => d.text.length > 0 || Boolean(d.gifUrl), {
    message: 'Message or GIF cannot be empty',
  });

const PatchSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('react'),
    messageId: z.string().min(1).max(100),
    emoji: z.string().trim().min(1).max(16, 'Invalid reaction emoji'),
  }),
  z.object({
    action: z.literal('pin'),
    messageId: z.string().min(1).max(100),
    pinned: z.boolean(),
  }),
]);

// Simple in-memory per-user post cooldown (3s) to prevent spam
const lastPostByUser = new Map<string, number>();

export async function GET(req: NextRequest) {
  try {
    const siteConfig = await getSiteConfig();
    const enabled = siteConfig.navVisibility.showCommunityChat !== false;

    const authResult = await verifyRequestCallerDetailed(req);
    const isAdmin =
      Boolean(authResult.caller) &&
      (authResult.caller!.role === 'admin' || authResult.caller!.role === 'super_admin');

    if (!enabled && !isAdmin) {
      return NextResponse.json({ enabled: false, messages: [], ttlHours: 24 });
    }

    const messages = await listChatMessages();
    return NextResponse.json({ enabled, messages, ttlHours: 24, isAdmin });
  } catch (err) {
    console.error('[Community Chat GET]', err);
    return NextResponse.json({ error: 'Failed to load chat messages' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const isAdmin = auth.caller.role === 'admin' || auth.caller.role === 'super_admin';
  const siteConfig = await getSiteConfig();
  if (siteConfig.navVisibility.showCommunityChat === false && !isAdmin) {
    return NextResponse.json({ error: 'Community chat is currently hidden by admin.' }, { status: 403 });
  }

  const now = Date.now();
  const prev = lastPostByUser.get(auth.caller.uid) || 0;
  if (!isAdmin && now - prev < 2500) {
    return NextResponse.json({ error: 'Please wait a moment before sending another message.' }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const parsed = PostMessageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid message' },
        { status: 400 }
      );
    }

    if (parsed.data.text) {
      const moderation = moderateCommunityMessage(parsed.data.text);
      if (!moderation.allowed) {
        return NextResponse.json(
          { error: moderation.reason || 'Message blocked by community safety rules.', category: moderation.category },
          { status: 400 }
        );
      }
    }

    lastPostByUser.set(auth.caller.uid, now);
    const message = await addChatMessage({
      userId: auth.caller.uid,
      userName: auth.caller.name || auth.caller.email?.split('@')[0] || 'DreamSync Member',
      userAvatar: parsed.data.userAvatar || null,
      isAdmin,
      text: parsed.data.text,
      gifUrl: parsed.data.gifUrl || null,
      replyToId: parsed.data.replyToId || null,
    });

    return NextResponse.json({ success: true, message }, { status: 201 });
  } catch (err) {
    console.error('[Community Chat POST]', err);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const isAdmin = auth.caller.role === 'admin' || auth.caller.role === 'super_admin';

  try {
    const raw = await req.json();
    const parsed = PatchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid action' },
        { status: 400 }
      );
    }

    if (parsed.data.action === 'react') {
      const updated = await toggleChatReaction(
        parsed.data.messageId,
        parsed.data.emoji,
        auth.caller.uid
      );
      if (!updated) return NextResponse.json({ error: 'Message not found or expired' }, { status: 404 });
      return NextResponse.json({ success: true, message: updated });
    }

    // Pin / Unpin requires admin
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin privileges required to pin messages.' }, { status: 403 });
    }
    const updated = await setChatMessagePinned(parsed.data.messageId, parsed.data.pinned);
    if (!updated) return NextResponse.json({ error: 'Message not found or expired' }, { status: 404 });
    await logAdminAudit({
      actorId: auth.caller.uid,
      actorEmail: auth.caller.email || null,
      action: parsed.data.pinned ? 'community_chat.pin' : 'community_chat.unpin',
      entity: `community_chat:${parsed.data.messageId}`,
    }).catch(() => {});
    return NextResponse.json({ success: true, message: updated });
  } catch (err) {
    console.error('[Community Chat PATCH]', err);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const isAdmin = auth.caller.role === 'admin' || auth.caller.role === 'super_admin';
  const { searchParams } = new URL(req.url);
  const clearAll = searchParams.get('clearAll') === 'true';
  const id = searchParams.get('id');

  if (clearAll) {
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin privileges required to clear chat.' }, { status: 403 });
    }
    await clearAllChatMessages();
    await logAdminAudit({
      actorId: auth.caller.uid,
      actorEmail: auth.caller.email || null,
      action: 'community_chat.clear_all',
      entity: 'community_chat',
    }).catch(() => {});
    return NextResponse.json({ success: true });
  }

  if (!id) {
    return NextResponse.json({ error: 'Missing message id' }, { status: 400 });
  }

  const res = await deleteChatMessage(id, auth.caller.uid, isAdmin);
  if (!res.ok) {
    return NextResponse.json(
      { error: res.reason === 'forbidden' ? 'You can only delete your own messages.' : 'Message not found' },
      { status: res.reason === 'forbidden' ? 403 : 404 }
    );
  }
  if (isAdmin) {
    await logAdminAudit({
      actorId: auth.caller.uid,
      actorEmail: auth.caller.email || null,
      action: 'community_chat.delete',
      entity: `community_chat:${id}`,
    }).catch(() => {});
  }
  return NextResponse.json({ success: true });
}
