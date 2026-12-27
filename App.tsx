import { type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { arSA } from '@clerk/localizations/ar-SA';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { MarketShell } from '@/components/market-shell';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import HomePage from '@/pages/home';
import ListingDetailPage from '@/pages/listing-detail';
import FavoritesPage from '@/pages/favorites';
import SellPage from '@/pages/sell';
import AdminPage from '@/pages/admin';
import AccountPage from '@/pages/account';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#c9a84e',
    colorForeground: '#f3efe4',
    colorMutedForeground: '#b4ad9d',
    colorDanger: '#dd7468',
    colorBackground: '#211f1a',
    colorInput: '#191813',
    colorInputForeground: '#f3efe4',
    colorNeutral: '#f3efe4',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    borderRadius: '0.8rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#211f1a] border border-[#403b30] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#f3efe4] font-bold',
    headerSubtitle: 'text-[#b4ad9d]',
    socialButtonsBlockButtonText: 'text-[#e9e2d3] font-medium',
    formFieldLabel: 'text-[#ded7c7]',
    footerActionLink: 'text-[#dfc36f] hover:text-[#edd788]',
    footerActionText: 'text-[#b4ad9d]',
    dividerText: 'text-[#a8a08e]',
    identityPreviewEditButton: 'text-[#dfc36f]',
    formFieldSuccessText: 'text-[#b7cd91]',
    alertText: 'text-[#f0b4aa]',
    logoBox: 'rounded-xl overflow-hidden',
    logoImage: 'rounded-xl',
    socialButtonsBlockButton: 'border border-[#484234] bg-[#29271f] hover:bg-[#343126]',
    formButtonPrimary: 'bg-[#c9a84e] text-[#19170f] hover:bg-[#ddbd62]',
    formFieldInput: 'bg-[#191813] border-[#474133] text-[#f3efe4]',
    footerAction: 'border-t border-[#3b372e]',
    dividerLine: 'bg-[#494334]',
    alert: 'border-[#74413a] bg-[#39221f]',
    otpCodeFieldInput: 'bg-[#191813] border-[#474133] text-[#f3efe4]',
    formFieldRow: 'text-[#ded7c7]',
    main: 'text-[#f3efe4]',
  },
};

function SignInPage() {
  return <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-[#171612] px-4 py-8" dir="rtl">
    <div className="text-center"><p className="text-xl font-extrabold text-[#f5efdf]">موتو <span className="text-[#d6b45f]">ماركت</span></p><p className="mt-2 text-sm text-[#aaa496]">سوق الدراجات في العراق</p></div>
    <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} appearance={clerkAppearance} />
  </div>;
}

function SignUpPage() {
  return <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-[#171612] px-4 py-8" dir="rtl">
    <div className="text-center"><p className="text-xl font-extrabold text-[#f5efdf]">موتو <span className="text-[#d6b45f]">ماركت</span></p><p className="mt-2 text-sm text-[#aaa496]">ابدأ البيع والشراء بثقة</p></div>
    <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} appearance={clerkAppearance} />
  </div>;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function RoutedPages() {
  return <RoutedErrorBoundary><Switch>
    <Route path="/" component={() => <MarketShell><HomePage /></MarketShell>} />
    <Route path="/listing/:id" component={() => <MarketShell><ListingDetailPage /></MarketShell>} />
    <Route path="/favorites" component={() => <MarketShell><FavoritesPage /></MarketShell>} />
    <Route path="/sell" component={() => <MarketShell><SellPage /></MarketShell>} />
    <Route path="/account" component={() => <MarketShell><AccountPage /></MarketShell>} />
    <Route path="/admin" component={() => <MarketShell><AdminPage /></MarketShell>} />
    <Route path="/sign-in/*?" component={SignInPage} />
    <Route path="/sign-up/*?" component={SignUpPage} />
    <Route component={NotFound} />
  </Switch></RoutedErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return <ClerkProvider
    publishableKey={clerkPubKey}
    proxyUrl={clerkProxyUrl}
    appearance={clerkAppearance}
    signInUrl={`${basePath}/sign-in`}
    signUpUrl={`${basePath}/sign-up`}
    localization={arSA}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
  >
    <QueryClientProvider client={queryClient}><RoutedPages /></QueryClientProvider>
  </ClerkProvider>;
}

function App() {
  return <WouterRouter base={basePath}><ClerkProviderWithRoutes /></WouterRouter>;
}

export default App;
