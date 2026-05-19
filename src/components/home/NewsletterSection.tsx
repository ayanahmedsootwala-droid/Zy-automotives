import React, { useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) { toast.error('Please enter a valid email address.'); return; }
    setSubmitted(true);
    toast.success('Subscribed! You will receive the latest deals and updates.');
  };

  return (
    <section className="py-20 md:py-24 border-y border-border">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-xl mx-auto text-center opacity-0 intersect:opacity-100 transition duration-700">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-px w-6 bg-primary" />
            <span className="text-primary text-xs font-semibold tracking-[0.2em] uppercase">Stay Informed</span>
            <div className="h-px w-6 bg-primary" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mb-3 text-balance">Get the Best Deals First</h2>
          <p className="text-muted-foreground text-sm mb-8 text-pretty">
            Subscribe to receive exclusive listings, auction alerts, and market insights delivered to your inbox.
          </p>

          {submitted ? (
            <div className="flex items-center justify-center gap-2 text-emerald-600 font-medium py-3">
              <CheckCircle className="w-5 h-5" />
              <span>You're subscribed! Welcome to XYZ Automobiles.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-2.5 max-w-md mx-auto">
              <Input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="flex-1 h-11"
                required
              />
              <Button type="submit" className="h-11 px-5 gap-2 shrink-0">
                Subscribe <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          )}

          <p className="text-muted-foreground/60 text-xs mt-4">No spam, ever. Unsubscribe at any time.</p>
        </div>
      </div>
    </section>
  );
}
