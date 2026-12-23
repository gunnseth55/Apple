import Link from 'next/link';
import Image from 'next/image';
import TopOrchardists from './components/TopOrchardists';
import HeroImage from './images/landing2.png';
import MerchantImage from './images/Become a merchant in apple country.png';
import MarketImage from './images/Selecting fresh apples at Himalayan market.png';
import OrchardImage from './images/Orchard Owner Coordinating Apple Harvest.png';

type ImageTileProps = {
  href: string;
  image: typeof MarketImage;
  alt: string;
  eyebrow: string;
  title: string;
  sizes?: string;
  className?: string;
};

function ImageTile({ href, image, alt, eyebrow, title, sizes = '(max-width: 1024px) 50vw, 25vw', className = '' }: ImageTileProps) {
  return (
    <Link href={href} className={`group relative isolate block min-h-48 overflow-hidden rounded-2xl bg-emerald-900 text-white sm:min-h-56 lg:min-h-0 ${className}`}>
      <Image src={image} alt={alt} fill sizes={sizes} className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 z-20 p-4 text-white sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-lime-200">{eyebrow}</p>
        <h2 className="mt-2 text-xl font-bold sm:text-2xl">{title}</h2>
      </div>
    </Link>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f3f7f0] text-emerald-950">
      <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-4 sm:py-5">
          <Link href="/" className="group flex items-center gap-3" aria-label="AppleMandi home">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-950 text-sm font-black text-lime-100 shadow-sm transition group-hover:rotate-[-4deg]">A<span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-lime-300" /></span>
            <span className="leading-tight"><span className="block text-lg font-extrabold tracking-tight text-emerald-950">AppleMandi</span><span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">Himachal harvests</span></span>
          </Link>

          <div className="flex flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-emerald-950 sm:gap-x-7">
            <Link href="/marketplace" className="navbar-link hover:font-bold">Marketplace</Link>
            <Link href="/predictions" className="navbar-link hover:font-bold">Price guide</Link>
            <Link href="/merchant/account" className="navbar-link hover:font-bold">Merchant sign in</Link>
          </div>

          <Link href="/onboarding" className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200">
            Become a merchant
          </Link>
        </div>
      </nav>

      <section aria-label="AppleMandi introduction" className="relative mx-4 h-[28rem] overflow-hidden rounded-2xl bg-emerald-100 shadow-sm sm:mx-6 lg:mx-auto lg:max-w-7xl">
        <Image src={HeroImage} alt="Apple orchards in Himachal Pradesh" fill priority sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" />
      </section>



      {/* grid section */}
      <main className="relative z-10 bg-[#f3f7f0]">
        <section aria-label="Explore AppleMandi" className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-12 sm:px-6 lg:h-[34rem] lg:grid-cols-2 lg:px-8">
          <Link href="/onboarding" className="group relative isolate block min-h-72 overflow-hidden rounded-2xl bg-emerald-900 shadow-sm ring-1 ring-emerald-950/10 lg:h-full">
            <Image src={MerchantImage} alt="Apple orchard in Himachal Pradesh" fill sizes="(max-width: 1024px) 100vw, 50vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 z-20 p-6 text-white sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-lime-200">For orchardists</p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Become a merchant</h1>
              <p className="mt-2 max-w-md text-sm text-white/90">Bring your harvest to AppleMandi and connect with buyers.</p>
            </div>
          </Link>
          {/* side grid */}
          <div className="grid min-h-[32rem] grid-cols-2 grid-rows-3 gap-4 sm:min-h-[38rem] lg:min-h-0 lg:h-full">
            <div className="row-span-2 col-start-1 row-start-1 h-full min-h-0">
              <ImageTile href="/marketplace" image={MarketImage} alt="Customer selecting apples at a Himalayan market" eyebrow="For customers" title="Buy apples" className="h-full min-h-0 sm:min-h-0" />
           
            </div>
            <Link href="/predictions" className="col-start-2 row-start-1 flex min-h-40 flex-col justify-between rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-sm ring-1 ring-emerald-950/10 transition hover:from-emerald-700 hover:to-emerald-900 sm:min-h-48 sm:p-6 lg:min-h-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">Plan your sale</p>
              <div><h2 className="text-xl font-bold sm:text-2xl">Check apple prices</h2><p className="mt-2 text-sm text-emerald-100">See estimated prices by district and variety.</p></div>
            </Link>
            
            <Link href="/marketplace" className="col-start-1 row-start-3 flex min-h-40 flex-col justify-between rounded-2xl bg-gradient-to-br from-lime-100 to-emerald-100 p-4 text-emerald-950 shadow-sm ring-1 ring-emerald-900/10 transition hover:from-lime-200 hover:to-emerald-100 sm:min-h-48 sm:p-6 lg:min-h-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">Meet local growers</p>
              <div><h2 className="text-xl font-bold sm:text-2xl">Explore orchardists</h2><p className="mt-2 text-sm text-emerald-900">Browse merchant shops across Himachal Pradesh.</p></div>
            </Link>
            <div className="row-span-2 col-start-2 row-start-2 h-full min-h-0">
            <ImageTile href="/merchant/workers" image={OrchardImage} alt="Orchard owner coordinating an apple harvest" eyebrow="For merchants" title="Manage workers" className="h-full min-h-0 sm:min-h-0" />
            </div>
           
          </div>
        </section>

        <section aria-labelledby="orchardists-heading" className="mx-auto max-w-7xl px-4 py-16 text-emerald-950 sm:px-6 lg:px-8">
          <div className="mb-6 flex justify-center text-center">
            <h2 id="orchardists-heading" className="block text-4xl font-extrabold tracking-tight text-emerald-950">Top Orchardists</h2>
          </div>
          <TopOrchardists />
        </section>

        <footer className="mx-4 overflow-hidden rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white text-emerald-950 shadow-sm sm:mx-6 lg:mx-auto lg:max-w-7xl">
          <div className="grid grid-cols-1 gap-8 p-6 sm:grid-cols-2 sm:p-10 lg:grid-cols-4 lg:p-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Himachal harvests</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">AppleMandi</h2>
              <p className="mt-3 max-w-xs text-sm leading-6 text-emerald-950/70">Connecting farmers, merchants, and buyers through a smarter agricultural marketplace.</p>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide">Quick links</h2>
              <div className="mt-4 flex flex-col gap-2.5 text-sm text-emerald-950/75">
                <Link href="/" className="transition hover:text-emerald-700">Home</Link><Link href="/marketplace" className="transition hover:text-emerald-700">Marketplace</Link><Link href="/predictions" className="transition hover:text-emerald-700">Predictions</Link>
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide">For merchants</h2>
              <div className="mt-4 flex flex-col gap-2.5 text-sm text-emerald-950/75">
                <Link href="/onboarding" className="transition hover:text-emerald-700">Become a Merchant</Link><Link href="/merchant/account" className="transition hover:text-emerald-700">Merchant Account</Link><Link href="/merchant/listings/new" className="transition hover:text-emerald-700">Add a Listing</Link><Link href="/merchant/workers" className="transition hover:text-emerald-700">Worker Management</Link>
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide">Support</h2>
              <div className="mt-4 flex flex-col gap-2.5 text-sm text-emerald-950/75">
                <Link href="/merchant/account" className="transition hover:text-emerald-700">Account help</Link><Link href="/marketplace" className="transition hover:text-emerald-700">Contact a merchant</Link>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-emerald-900/10 bg-white/35 px-6 py-4 text-xs text-emerald-950/70 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-12">
            <p>&#169; 2026 AppleMandi. All rights reserved.</p>
            <p>Built and managed by <span className="font-semibold text-emerald-900">Gunn Buckseth</span>.</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
