import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getBlogPost, getBlogSlugs } from '@/lib/blog';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return { title: 'Not Found' };

  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      url: `/blog/${slug}`,
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      siteName: 'Skyland Homes',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Skyland Homes, a portfolio demo by Mark Chester Santos' }],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: {
      '@type': 'Person',
      name: post.author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Skyland Homes',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://philippine-skyland.vercel.app/blog/${post.slug}`,
    },
  };

  // Small markdown renderer for our own posts in content/blog. Line based so lists
  // get a real <ul>/<ol>, tables get a <table>, and the post's own "# " title is
  // dropped (the page already renders post.title as the only <h1>).
  function renderMarkdown(content: string): string {
    const inline = (t: string) =>
      t
        .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-secondary-900 dark:text-white">$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="bg-secondary-100 dark:bg-secondary-700 px-1.5 py-0.5 rounded text-sm">$1</code>');
    const out: string[] = [];
    let list: 'ul' | 'ol' | null = null;
    let table = false;
    let para: string[] = [];
    const flushPara = () => {
      if (para.length) out.push(`<p class="mb-4 text-secondary-700 dark:text-secondary-300 leading-relaxed">${inline(para.join(' '))}</p>`);
      para = [];
    };
    const closeBlocks = () => {
      flushPara();
      if (list) { out.push(`</${list}>`); list = null; }
      if (table) { out.push('</tbody></table></div>'); table = false; }
    };
    for (const raw of content.split('\n')) {
      const line = raw.trimEnd();
      let m: RegExpMatchArray | null;
      if (!line.trim()) { closeBlocks(); continue; }
      if (/^# /.test(line)) { closeBlocks(); continue; }
      if ((m = line.match(/^### (.*)$/))) { closeBlocks(); out.push(`<h3 class="text-xl font-semibold text-secondary-900 dark:text-white mt-8 mb-3">${inline(m[1])}</h3>`); continue; }
      if ((m = line.match(/^## (.*)$/))) { closeBlocks(); out.push(`<h2 class="text-2xl font-bold text-secondary-900 dark:text-white mt-10 mb-4">${inline(m[1])}</h2>`); continue; }
      if (/^---$/.test(line)) { closeBlocks(); out.push('<hr class="my-8 border-secondary-200 dark:border-secondary-700" />'); continue; }
      if (/^\|.*\|$/.test(line)) {
        if (/^\|[\s:|-]+\|$/.test(line)) continue; // header separator row
        if (!table) { closeBlocks(); out.push('<div class="overflow-x-auto my-6" tabindex="0" role="region" aria-label="Table"><table class="border-collapse"><tbody>'); table = true; }
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        out.push(`<tr>${cells.map((c) => `<td class="border border-secondary-200 dark:border-secondary-700 px-4 py-2">${inline(c)}</td>`).join('')}</tr>`);
        continue;
      }
      const ul = line.match(/^- (.*)$/);
      const ol = line.match(/^[0-9]+\. (.*)$/);
      if (ul || ol) {
        const kind = ul ? 'ul' : 'ol';
        if (list !== kind) { closeBlocks(); out.push(kind === 'ul' ? '<ul class="list-disc ml-6 mb-4">' : '<ol class="list-decimal ml-6 mb-4">'); list = kind; }
        out.push(`<li class="mb-1">${inline((ul ?? ol)![1])}</li>`);
        continue;
      }
      if (list || table) closeBlocks();
      para.push(line.trim());
    }
    closeBlocks();
    return out.join('\n');
  }

  return (
    <main className="min-h-screen bg-secondary-50 dark:bg-secondary-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="bg-white dark:bg-secondary-800 border-b border-secondary-200 dark:border-secondary-700">
        <div className="container mx-auto px-4 py-3">
          <nav aria-label="Breadcrumb" className="text-sm text-secondary-600 dark:text-secondary-400">
            <Link href="/" className="hover:text-primary-600">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href="/blog" className="hover:text-primary-600">Blog</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-secondary-900 dark:text-white">{post.title}</span>
          </nav>
        </div>
      </div>

      <article className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="bg-white dark:bg-secondary-800 rounded-lg shadow-md p-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-xs font-medium text-primary-800 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/40 px-3 py-1 rounded-full">
              {post.category}
            </span>
            <span className="text-sm text-secondary-500">{post.date}</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 dark:text-white mb-4">
            {post.title}
          </h1>

          <p className="text-secondary-600 dark:text-secondary-400 mb-6 text-lg">
            {post.description}
          </p>

          <div className="flex items-center gap-2 mb-8 pb-6 border-b border-secondary-200 dark:border-secondary-700">
            <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center">
              <span className="text-primary-600 font-bold">{post.author.split(' ').map((n) => n[0]).join('')}</span>
            </div>
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">{post.author}</p>
              <p className="text-xs text-secondary-500">Example article</p>
            </div>
          </div>

          <div
            className="prose prose-lg max-w-none text-secondary-700 dark:text-secondary-300"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }}
          />

          <div className="mt-10 pt-6 border-t border-secondary-200 dark:border-secondary-700">
            <p className="text-secondary-600 dark:text-secondary-400 mb-4">
              Questions about this demo?
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="mailto:chesrakzxc@gmail.com" className="px-4 py-2 bg-secondary-200 dark:bg-secondary-700 text-secondary-900 dark:text-white rounded-lg text-sm font-medium hover:bg-secondary-300 dark:hover:bg-secondary-600 transition-colors">
                Email: chesrakzxc@gmail.com
              </a>
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
