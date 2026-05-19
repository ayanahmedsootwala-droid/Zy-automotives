import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import { supabase } from '@/db/supabase';
import type { BlogPost } from '@/types/types';
import { Skeleton } from '@/components/ui/skeleton';
import LazyImage from '@/components/common/LazyImage';

export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase.from('blog_posts').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
      .then(({ data }) => { if (data) setPost(data as BlogPost); setLoading(false); });
  }, [slug]);

  return (
    <div className="min-h-screen bg-background font-montserrat">
      <Header />
      <div className="pt-16">
        <div className="container mx-auto px-4 md:px-6 py-12 max-w-3xl">
          <Button variant="ghost" onClick={() => navigate('/blog')} className="gap-2 mb-6 text-muted-foreground hover:text-foreground -ml-2">
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Button>
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="aspect-video w-full rounded-xl" />
              <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}</div>
            </div>
          ) : !post ? (
            <div className="text-center py-16">
              <p className="font-medium mb-4">Article not found</p>
              <Button onClick={() => navigate('/blog')}>Browse Blog</Button>
            </div>
          ) : (
            <article>
              <div className="mb-4 flex flex-wrap gap-2">
                {(post.tags || []).map(tag => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-3 text-balance">{post.title}</h1>
              {post.excerpt && <p className="text-muted-foreground mb-4 text-pretty">{post.excerpt}</p>}
              <p className="text-xs text-muted-foreground mb-8">
                {post.published_at ? new Date(post.published_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
              </p>
              {post.cover_image && (
                <div className="aspect-video overflow-hidden rounded-xl mb-8">
                  <LazyImage src={post.cover_image} alt={post.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap text-pretty">
                {post.content}
              </div>
            </article>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
