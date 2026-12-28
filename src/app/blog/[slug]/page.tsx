import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import { getBlogPostBySlug, getSafeVideoEmbedUrl } from '@/lib/blog-store';
import { getCanonicalOrigin } from '@/lib/auth-utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, false);
  if (!post) return { title: 'Article Not Found' };

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;

  return {
    title,
    description,
    keywords: post.tags,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title,
      description,
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      images: post.coverImage ? [post.coverImage] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, false);
  if (!post) notFound();

  const videoEmbed = getSafeVideoEmbedUrl(post.videoUrl);
  const canonicalUrl = `${getCanonicalOrigin()}/blog/${post.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    image: post.coverImage || undefined,
    author: { '@type': 'Person', name: post.authorName },
    publisher: { '@type': 'Organization', name: 'DreamSync' },
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: canonicalUrl,
  };

  return (
    <article className="min-h-screen py-10 px-4 sm:px-6 max-w-3xl mx-auto space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-stone-500 hover:text-blue-600 transition">
        <ArrowLeft className="h-4 w-4" /> Back to Blog
      </Link>

      <header className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              {tag}
            </span>
          ))}
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900 leading-tight">{post.title}</h1>
        {post.excerpt && <p className="text-lg text-stone-500 leading-relaxed">{post.excerpt}</p>}
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-400 pt-2">
          <span className="inline-flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> {post.authorName}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {post.readMinutes} min read</span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
          </span>
        </div>
      </header>

      {post.coverImage && !post.coverImage.includes('DreamSynclogo') ? (
        <img src={post.coverImage} alt={post.title} className="w-full max-h-[460px] object-cover rounded-3xl border border-[var(--border)] shadow-sm" />
      ) : (
        <div className="relative rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 p-8 sm:p-12 overflow-hidden shadow-md">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
          <div className="absolute -left-10 -bottom-10 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl" />
          <p className="relative z-10 text-xs font-bold uppercase tracking-widest text-blue-100 mb-2">DreamSync Featured Guide</p>
          <p className="relative z-10 text-2xl sm:text-3xl font-extrabold text-white leading-tight">{post.title}</p>
        </div>
      )}

      {videoEmbed?.type === 'iframe' && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border)] shadow-sm bg-black">
          <iframe
            src={videoEmbed.src}
            title={post.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      )}

      {videoEmbed?.type === 'video' && (
        <video src={videoEmbed.src} controls className="w-full rounded-2xl border border-[var(--border)] shadow-sm" />
      )}

      <div
        className="ds-article-body text-base text-stone-700 leading-relaxed space-y-4 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-stone-900 [&_h2]:pt-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-stone-900 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-stone-600 [&_a]:text-blue-600 [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: post.contentHtml }}
      />
    </article>
  );
}
