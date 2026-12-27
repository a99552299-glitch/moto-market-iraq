import { Link, useLocation } from 'wouter';
import { useUser, useClerk } from '@clerk/react';
import { Bike, Heart, House, LogIn, LogOut, Menu, Plus, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { getGetMyProfileQueryKey, useGetMyProfile } from '@workspace/api-client-react';

export function MarketShell({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const admin = user?.publicMetadata?.role === 'admin';
  const userName = user?.fullName || user?.firstName || 'مستخدم موتو';
  const profileQuery = useGetMyProfile({
    query: {
      enabled: Boolean(user),
      queryKey: [...getGetMyProfileQueryKey(), user?.id],
      retry: false,
    },
  });

  const navItems = [
    { href: '/', label: 'السوق', icon: House },
    { href: '/favorites', label: 'المفضلة', icon: Heart },
    ...(user ? [{ href: '/account', label: 'حسابي', icon: UserRound }] : []),
    { href: '/sell', label: 'أضف إعلاناً', icon: Plus },
    ...(admin ? [{ href: '/admin', label: 'الإدارة', icon: Bike }] : []),
  ];
  return (
    <div className="market-shell" dir="rtl" data-account-status={profileQuery.data?.status ?? 'loading'}>
      <header className="sticky top-0 z-40 border-b border-[#38342a] bg-[#171612]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between px-4 sm:px-7">
          <Link href="/" className="flex items-center gap-3" data-testid="link-brand-home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#c9a84e] text-[#19170f]"><Bike size={22} strokeWidth={2.4} /></span>
            <span className="leading-tight">
              <span className="block text-[18px] font-extrabold tracking-tight text-[#f5efdf]">موتو <span className="gold-text">ماركت</span></span>
              <span className="block text-[10px] tracking-[.16em] text-[#908a7a]">سوق الدراجات في العراق</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
            {navItems.map(({ href, label }) => <Link key={href} href={href} data-testid={`nav-${href.slice(1) || 'home'}`} className={`rounded-lg px-4 py-2 text-sm transition ${location === href ? 'bg-[#302b1d] text-[#e2c26e]' : 'text-[#c1bbad] hover:bg-[#24221d] hover:text-white'}`}>{label}</Link>)}
          </nav>
          <div className="hidden items-center gap-3 sm:flex">
            {user ? <>
              <span className="max-w-32 truncate text-sm text-[#c5beaf]" data-testid="text-current-user">{userName}</span>
              <button onClick={() => signOut({ redirectUrl: base || '/' })} className="outline-button flex h-10 items-center gap-2 rounded-lg px-3 text-sm" data-testid="button-sign-out"><LogOut size={16} /> خروج</button>
            </> : <Link href="/sign-in" className="outline-button flex h-10 items-center gap-2 rounded-lg px-3 text-sm" data-testid="link-sign-in"><LogIn size={16} /> دخول</Link>}
            <Link href="/sell" className="gold-button flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold" data-testid="button-header-sell"><Plus size={17} /> بيع دراجتك</Link>
          </div>
          <button type="button" onClick={() => setMenuOpen((v) => !v)} className="outline-button grid h-10 w-10 place-items-center rounded-lg md:hidden" aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'} data-testid="button-mobile-menu">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
        {menuOpen && <nav className="border-t border-[#38342a] px-4 py-3 md:hidden" aria-label="تنقل الجوال">{navItems.map(({ href, label, icon: Icon }) => <Link onClick={() => setMenuOpen(false)} key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#e9e2d3]" data-testid={`mobile-nav-${href.slice(1) || 'home'}`}><Icon size={18} className="gold-text" />{label}</Link>)}{user ? <button onClick={() => signOut({ redirectUrl: base || '/' })} className="flex w-full items-center gap-3 px-3 py-3 text-sm text-[#e9e2d3]" data-testid="mobile-sign-out"><LogOut size={18} /> خروج</button> : <Link onClick={() => setMenuOpen(false)} href="/sign-in" className="flex items-center gap-3 px-3 py-3 text-sm text-[#e9e2d3]" data-testid="mobile-sign-in"><LogIn size={18} /> دخول</Link>}</nav>}
      </header>
      <main>{children}</main>
      <footer className="mt-16 border-t border-[#38342a] bg-[#14130f]">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-2 px-4 py-7 text-xs text-[#878174] sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <span>موتو ماركت — سوق محلي للدراجات في العراق</span>
          <span>الإعلانات والصور والمفضلة محفوظة بأمان وتظهر على كل أجهزتك.</span>
        </div>
      </footer>
    </div>
  );
}
