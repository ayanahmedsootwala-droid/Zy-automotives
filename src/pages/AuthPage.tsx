import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import ZedYLogo from '@/components/common/ZedYLogo';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ fullName: '', email: '', password: '', agreed: false });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) { toast.error('Please fill in all fields'); return; }
    setLoading(true);
    const { error } = await signIn(loginForm.email, loginForm.password);
    setLoading(false);
    if (error) { toast.error(error.message || 'Login failed'); return; }
    toast.success('Welcome back!');
    navigate('/');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerForm.fullName || !registerForm.email || !registerForm.password) { toast.error('Please fill in all fields'); return; }
    if (!registerForm.agreed) { toast.error('Please accept the User Agreement'); return; }
    if (registerForm.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    const { error } = await signUp(registerForm.email, registerForm.password, registerForm.fullName);
    setLoading(false);
    if (error) { toast.error(error.message || 'Registration failed'); return; }
    toast.success('Account created! Welcome to ZY Automobiles.');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-foreground">
        <div className="absolute inset-0 hero-overlay" />
        <img
          src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80"
          alt="Luxury car"
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 flex flex-col justify-center px-16">
          <Link to="/" className="flex items-center gap-3 mb-12">
            <ZedYLogo light size={36} />
          </Link>
          <h2 className="text-white text-4xl font-bold leading-tight mb-4 text-balance">
            Pakistan's Premier Luxury Automotive Marketplace
          </h2>
          <p className="text-white/70 text-base leading-relaxed">
            Browse thousands of verified vehicles, compare prices, and find your perfect drive with confidence.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6">
            {[['5,000+', 'Cars Listed'], ['12,000+', 'Happy Customers'], ['25+', 'Cities']].map(([v, l]) => (
              <div key={l}>
                <div className="text-primary text-2xl font-bold">{v}</div>
                <div className="text-white/60 text-xs mt-1">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <ZedYLogo size={32} />
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Create Account</TabsTrigger>
            </TabsList>

            {/* Login Tab */}
            <TabsContent value="login">
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
                <p className="text-muted-foreground text-sm mt-1">Sign in to your ZY Automobiles account</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="login-email" className="text-sm font-normal">Email Address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="your@email.com"
                      className="pl-10"
                      value={loginForm.email}
                      onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="login-password" className="text-sm font-normal">Password</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      className="pl-10 pr-10"
                      value={loginForm.password}
                      onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </TabsContent>

            {/* Register Tab */}
            <TabsContent value="register">
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-foreground">Create account</h1>
                <p className="text-muted-foreground text-sm mt-1">Join thousands of car buyers and sellers</p>
              </div>
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label htmlFor="reg-name" className="text-sm font-normal">Full Name</Label>
                  <div className="relative mt-1">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="reg-name" placeholder="Ahmed Raza" className="pl-10" value={registerForm.fullName} onChange={e => setRegisterForm(p => ({ ...p, fullName: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="reg-email" className="text-sm font-normal">Email Address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="reg-email" type="email" placeholder="your@email.com" className="pl-10" value={registerForm.email} onChange={e => setRegisterForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="reg-password" className="text-sm font-normal">Password</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min. 6 characters"
                      className="pl-10 pr-10"
                      value={registerForm.password}
                      onChange={e => setRegisterForm(p => ({ ...p, password: e.target.value }))}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="agree"
                    checked={registerForm.agreed}
                    onCheckedChange={v => setRegisterForm(p => ({ ...p, agreed: !!v }))}
                    className="mt-0.5"
                  />
                  <Label htmlFor="agree" className="text-sm font-normal text-muted-foreground cursor-pointer">
                    I agree to the{' '}
                    <span className="text-primary underline cursor-pointer">User Agreement</span>
                    {' '}and{' '}
                    <span className="text-primary underline cursor-pointer">Privacy Policy</span>
                  </Label>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">← Back to Homepage</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
