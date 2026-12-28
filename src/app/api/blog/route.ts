import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listBlogPosts, saveBlogPost, deleteBlogPost } from '@/lib/blog-store';
import { requireAdmin, verifyRequestCaller } from '@/lib/auth-utils';
import { logAdminAudit } from '@/lib/admin-audit';

const BlogPostSchema = z.object({
  id: z.string().max(128).optional(),
  slug: z.string().max(140).optional(),
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  excerpt: z.string().max(500).optional(),
  contentHtml: z.string().min(10, 'Content is too short').max(500_000),
  coverImage: z
    .string()
    .max(900_000)
    .refine(
      (v) => v === '' || v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/') || v.startsWith('data:image/'),
      'Cover image must be a valid URL, relative path, or uploaded image'
    )
    .optional(),
  videoUrl: z.string().url().max(600).optional().or(z.literal('')),
  authorName: z.string().max(100).optional(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  seoTitle: z.string().max(120).optional(),
  seoDescription: z.string().max(260).optional(),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const wantAll = searchParams.get('all') === '1';

  let includeDrafts = false;
  if (wantAll) {
    const caller = await verifyRequestCaller(req);
    includeDrafts = caller?.role === 'admin' || caller?.role === 'super_admin';
  }

  const posts = await listBlogPosts(includeDrafts);
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = BlogPostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid post data', details: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const post = await saveBlogPost({
    ...parsed.data,
    authorName: parsed.data.authorName || admin.caller.name || admin.caller.email || 'DreamSync Team',
  });

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: post.status === 'published' ? 'blog.published' : 'blog.saved_draft',
    entity: `blog:${post.slug}`,
    metadata: { title: post.title, status: post.status },
  });

  return NextResponse.json({ post }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing post id' }, { status: 400 });
  }

  await deleteBlogPost(id);
  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'blog.deleted',
    entity: `blog:${id}`,
  });

  return NextResponse.json({ success: true });
}
