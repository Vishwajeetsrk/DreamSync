import Link from 'next/link';
import type { Metadata } from 'next';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';
import { listBlogPosts } from '@/lib/blog-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog & Career Guides | DreamSync',
  description: 'Actionable career guides, ATS resume strategies, interview tips, and AI learning playbooks for Indian students and youth.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'DreamSync Blog & Career Guides',
    description: 'Actionable career guides, ATS resume tips, and AI learning playbooks.',
    type: 'website',
  },
};

export default async function BlogIndexPage() {
  const posts = await listBlogPosts(false);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 max-w-6xl mx-auto space-y-10">
      <header className="space-y-3 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
          <BookOpen className="h-4 w-4" /> DreamSync Journal
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">Blog &amp; Career Guides</h1>
        <p className="text-stone-500 text-base">Practical playbooks on resumes, ATS checks, roadmaps, and building your future.</p>
      </header>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-12 text-center space-y-3">
          <p className="text-lg font-bold text-stone-800">No articles published yet</p>
          <p className="text-sm text-stone-500">Check back soon — or publish your first guide from the Admin Blog Studio.</p>
          <div className="pt-2">
            <Link href="/dashboard" className="btn-primary !px-6 !py-2.5 text-sm">Explore Career Tools</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] overflow-hidden hover:border-blue-200 hover:shadow-md transition flex flex-col"
            >
              {post.coverImage && (
                <img src={post.coverImage} alt={post.title} className="w-full h-48 object-cover" />
              )}
              <div className="p-6 flex flex-col flex-1 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-xl font-extrabold group-hover:text-blue-600 transition line-clamp-2">{post.title}</h2>
                <p className="text-sm text-stone-500 line-clamp-3 flex-1">{post.excerpt}</p>
                <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs font-semibold text-stone-400">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {post.readMinutes} min read</span>
                  <span className="inline-flex items-center gap-1 text-blue-600">Read <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
