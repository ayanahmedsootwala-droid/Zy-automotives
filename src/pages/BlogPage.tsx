import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import { supabase } from '@/db/supabase';
import type { BlogPost } from '@/types/types';
import { Skeleton } from '@/components/ui/skeleton';
import LazyImage from '@/components/common/LazyImage';

export default function BlogPage() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    supabase.from('blog_posts').select('*').eq('status', 'published')
      .order('published_at', { ascending: false })
      .then(({ data }) => { if (data) setPosts(data as BlogPost[]); setLoading(false); });
  }, []);

  const filtered = search ? posts.filter(p => p.title.toLowerCase().includes(search.toLowerCase())) : posts;

  return (
    <div className="min-h-screen bg-background font-montserrat">
      <Header />
      <div className="pt-16">
        <div className="bg-foreground py-12">
          <div className="container mx-auto px-4 md:px-6 text-center">
            <h1 className="text-3xl font-bold text-white mb-3">Automotive Blog</h1>
            <p className="text-white/60 text-sm">News, tips, and insights from Pakistan's automotive world</p>
            <div className="relative mt-6 max-w-md mx-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search articles..." className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 md:px-6 py-12">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <p>No articles found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filtered.map((post, idx) => (
                <article key={post.id} className="group cursor-pointer" onClick={() => navigate(`/blog/${post.slug}`)}>
                  <div className={`relative overflow-hidden rounded-xl mb-4 ${idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
                    {post.cover_image ? (
                      <LazyImage src={post.cover_image} alt={post.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full bg-muted" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(post.tags || []).slice(0, 2).map(tag => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
                  </div>
                  <h2 className="font-semibold group-hover:text-primary transition-colors text-balance">{post.title}</h2>
                  {post.excerpt && <p className="text-sm text-muted-foreground mt-1 line-clamp-2 text-pretty">{post.excerpt}</p>}
                  <p className="text-xs text-muted-foreground mt-2">{post.published_at ? new Date(post.published_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
