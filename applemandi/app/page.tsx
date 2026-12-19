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
    <div className="min-h-screen">
      <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 py-7 sm:gap-x-12 sm:py-9">
          <Link href="/" className="navbar-link hover:font-bold">Home</Link>
          <Link href="/marketplace" className="navbar-link hover:font-bold">Marketplace</Link>
          <Link href="/merchant/account" className="navbar-link hover:font-bold">Merchant account</Link>
          <Link href="/predictions" className="navbar-link hover:font-bold">Predictions</Link>
          <Link href="/" className="navbar-link hover:font-bold">About</Link>
        </div>
      </nav>

      <div className="sticky top-0 z-0 ml-16 mr-16 h-140 rounded-2xl bg-green-200">
        <div className="flex justify-center">
          <Image src={HeroImage} alt="" className="rounded-2xl object-cover" />
        </div>
      </div>

      <main className="relative z-10 bg-background">
        <section aria-label="Explore AppleMandi" className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-12 sm:px-6 lg:h-[34rem] lg:grid-cols-2 lg:px-8">
          <Link href="/onboarding" className="group relative isolate block min-h-72 overflow-hidden rounded-2xl bg-amber-100 lg:h-full">
            <Image src={MerchantImage} alt="Apple orchard in Himachal Pradesh" fill sizes="(max-width: 1024px) 100vw, 50vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 z-20 p-6 text-white sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-lime-200">For orchardists</p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Become a merchant</h1>
              <p className="mt-2 max-w-md text-sm text-white/90">Bring your harvest to AppleMandi and connect with buyers.</p>
            </div>
          </Link>

          <div className="grid min-h-[32rem] grid-cols-2 grid-rows-3 gap-4 sm:min-h-[38rem] lg:min-h-0 lg:h-full">
            <div className="row-span-2 col-start-1 row-start-1 h-full min-h-0">
              <ImageTile href="/marketplace" image={MarketImage} alt="Customer selecting apples at a Himalayan market" eyebrow="For customers" title="Buy apples" className="h-full min-h-0 sm:min-h-0" />
           
            </div>
            <Link href="/predictions" className="col-start-2 row-start-1 flex min-h-40 flex-col justify-between rounded-2xl bg-emerald-800 p-4 text-white transition hover:bg-emerald-900 sm:min-h-48 sm:p-6 lg:min-h-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">Plan your sale</p>
              <div><h2 className="text-xl font-bold sm:text-2xl">Check apple prices</h2><p className="mt-2 text-sm text-emerald-100">See estimated prices by district and variety.</p></div>
            </Link>
            
            <Link href="/marketplace" className="col-start-1 row-start-3 flex min-h-40 flex-col justify-between rounded-2xl bg-lime-100 p-4 text-emerald-950 transition hover:bg-lime-200 sm:min-h-48 sm:p-6 lg:min-h-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">Meet local growers</p>
              <div><h2 className="text-xl font-bold sm:text-2xl">Explore orchardists</h2><p className="mt-2 text-sm text-emerald-900">Browse merchant shops across Himachal Pradesh.</p></div>
            </Link>
            <div className="row-span-2 col-start-2 row-start-2 h-full min-h-0">
            <ImageTile href="/merchant/workers" image={OrchardImage} alt="Orchard owner coordinating an apple harvest" eyebrow="For merchants" title="Manage workers" className="h-full min-h-0 sm:min-h-0" />
            </div>
           
          </div>
        </section>

        <section aria-labelledby="orchardists-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-6 flex justify-center text-center">
            <h2 id="orchardists-heading" className="text-3xl font-semibold sm:text-4xl">Top Orchardists</h2>
          </div>
          <TopOrchardists />
        </section>

        <footer className="mx-4 rounded-2xl bg-pink-100 sm:mx-6 lg:mx-auto lg:max-w-7xl">
          <div className="grid grid-cols-1 gap-8 p-6 sm:grid-cols-2 sm:p-10 lg:grid-cols-4 lg:p-12">
            <div>
              <h2 className="text-3xl font-semibold">AppleMandi</h2>
              <p className="mt-3 text-sm leading-6">Connecting farmers, merchants, and buyers through a smarter agricultural marketplace.</p>
            </div>
            <div>
              <h2 className="text-xl font-semibold">Quick Links</h2>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link href="/">Home</Link><Link href="/marketplace">Marketplace</Link><Link href="/predictions">Predictions</Link>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-semibold">For Merchants</h2>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link href="/onboarding">Become a Merchant</Link><Link href="/merchant/account">Merchant Account</Link><Link href="/merchant/listings/new">Add a Listing</Link><Link href="/merchant/workers">Worker Management</Link>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-semibold">Support</h2>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link href="/merchant/account">Account help</Link><Link href="/marketplace">Contact a merchant</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-black/10 px-6 py-4 text-sm sm:px-10 lg:px-12">© 2026 AppleMandi. All rights reserved.</div>
        </footer>
      </main>
    </div>
  );
}
