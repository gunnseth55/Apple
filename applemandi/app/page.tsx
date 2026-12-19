import Link from 'next/link';
import TopOrchardists from './components/TopOrchardists';
import Image1 from './images/landing2.png';
import Image from 'next/image';
import Image3 from './images/Become a merchant in apple country.png';
import Image4 from './images/Selecting fresh apples at Himalayan market.png';
import Image5 from './images/Orchard Owner Coordinating Apple Harvest.png';

export default function Home() {
  return (
    <div>
      <nav>
        <div>
          <div className="flex flex-wrap justify-center gap-12 px-20 py-10">
            <Link href="/" className="navbar-link hover:font-bold">Home</Link>
            <Link href="/marketplace" className="navbar-link hover:font-bold">Marketplace</Link>
            <Link href="/merchant/account" className="navbar-link hover:font-bold">Merchant account</Link>
            <Link href="/predictions" className="navbar-link hover:font-bold">Predictions</Link>
            <Link href="/" className="navbar-link hover:font-bold">About</Link>
          </div>
        </div>
      </nav>

      <div className="sticky top-0 z-0 ml-16 mr-16 h-140 rounded-2xl bg-green-200">
        <div className="flex justify-center">
          <Image src={Image1} alt="" className="rounded-2xl object-cover" />
        </div>
      </div>

      <div className="relative z-10 bg-background">
        <div className="ml-40 mr-40 h-120 py-16">
          <div className="grid h-100 grid-cols-2 gap-4">
            <Link href="/onboarding" className="group relative isolate block h-full overflow-hidden rounded-2xl bg-amber-100">
              <Image src={Image3} alt="Apple orchard in Himachal Pradesh" fill sizes="(max-width: 640px) 100vw, 50vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 z-20 p-6 text-white sm:p-8">
                <p className="text-sm font-semibold uppercase tracking-widest text-lime-200">For orchardists</p>
                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Become a merchant</h1>
                <p className="mt-2 max-w-md text-sm text-white/90">Bring your harvest to AppleMandi and connect with buyers.</p>
              </div>
            </Link>

            <div>
              <div className="grid h-full grid-flow-col grid-rows-3 gap-4">
                <div className="rounded-2xl bg-amber-300" />
                <Link href="/marketplace" className="group relative isolate row-span-2 block min-h-0 overflow-hidden rounded-2xl bg-orange-300">
                  <Image src={Image4} alt="Customer selecting fresh apples at a Himalayan market" fill sizes="(max-width: 640px) 100vw, 50vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 z-20 p-2 text-white sm:p-8">
                    <p className="text-sm font-semibold uppercase tracking-widest text-lime-200">For customers</p>
                    <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Buy Apples</h2>
                    <p className="mt-2 max-w-md text-sm text-white/90">Choose from the top orchardists from Himachal.</p>
                  </div>
                </Link>
                <Link href="/merchant/workers" className="group relative isolate block min-h-0 overflow-hidden rounded-2xl bg-blue-300">
                  <Image src={Image5} alt="Orchard owner coordinating an apple harvest" fill sizes="(max-width: 640px) 100vw, 50vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 z-20 p-2 text-white sm:p-8">
                    <p className="text-sm font-semibold uppercase tracking-widest text-lime-200">For merchants</p>
                    <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Manage workers</h2>
                  </div>
                </Link>
                <div className="rounded-2xl bg-green-300" />
                <div className="rounded-2xl bg-pink-300" />
              </div>
            </div>
          </div>
        </div>

        <div className="ml-40 mr-40 py-18">
          <div>
            <div className="mb-6 flex justify-center"><h2 className="text-4xl">Top Orchardists</h2></div>
            <TopOrchardists />
          </div>
        </div>

        <div className="ml-16 mr-16 h-140 rounded-2xl bg-pink-200">
          <div className="grid h-full grid-cols-2 grid-rows-2 gap-4 p-14">
            <div><h2 className="text-4xl">AppleMandi</h2><div>Connecting farmers, merchants, and buyers through a smarter agricultural marketplace.</div><div className="flex flex-row gap-2"><Link href="/">Instagram</Link><Link href="/">Facebook</Link><Link href="/">LinkedIn</Link></div></div>
            <div><h2 className="text-2xl">Quick Links</h2><div className="flex flex-col"><Link href="/">Home</Link><Link href="/marketplace">Marketplace</Link><Link href="/predictions">Predictions</Link><Link href="/">About Us</Link></div></div>
            <div><h2 className="text-2xl">For Merchants</h2><div className="flex flex-col"><Link href="/onboarding">Become a Merchant</Link><Link href="/merchant/account">Merchant Account</Link><Link href="/merchant/listings/new">Manage Listings</Link><Link href="/merchant/listings/new">Pricing Insights</Link><Link href="/merchant/workers">Worker Management</Link></div></div>
            <div><h2 className="text-2xl">Supports &amp; Legal</h2><div className="flex flex-col"><Link href="/">Help Center</Link><Link href="/">Contact Us</Link><Link href="/">Privacy Policy</Link><Link href="/">Terms of Service</Link></div></div>
          </div>
        </div>

        <footer><div className="flex flex-row justify-between px-4 py-4"><div>© 2026 AppleMandi. All rights reserved.</div><div>English | हिन्दी</div></div></footer>
      </div>
    </div>
  );
}

