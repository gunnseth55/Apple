'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image'


export default function MarketPlace() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orchardists, setOrchardists] = useState([]);
  useEffect(()=>{
    let active=true;
    async function loadOrchardists(){
        try{
            const response=await fetch('/api/merchants', { cache: 'no-store' });
            if(!response.ok)throw new Error("Could not load the Merchants")
            const result=await response.json()
            if(active)setOrchardists(result.data ?? [])
        }catch(err){
            if (active) setError(err.message || 'Could not load orchardists.');
        }finally{
            if (active) setLoading(false);
        }
    }
    loadOrchardists();
    return ()=>{
        active=false
    };
  },[]);
  if(loading){
    return <p className="text-center text-slate-500">Loading merchants.......</p>;
  }
  if (error) {
    return <p role="status" className="text-center text-red-700">{error}</p>;
  }

  if (orchardists.length === 0) {
    return <p className="text-center text-slate-500">No Merchants have registered yet.</p>;
  }

    return(
        <div className='p-4 px-18 py-10'>
          <Link href="/" className='navbar-link hover:font-bold'>
            HOME
          </Link>
        <div className='flex flex-col items-center p-6'>
            <h1 className='text-2xl font-semibold'>This is the MarketPlace</h1>
            <p>Merchants</p>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {orchardists.map((merchants)=>(
                <>
                <Link key={merchants.id} href={`/merchant/${merchants.id}`}>
                    <article key={merchants.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {merchants.profileImageUrl ? (
            <Image
              src={merchants.profileImageUrl}
              alt={`${merchants.shopName} orchard`}
              width={540}
              height={260}
              unoptimized
              className="h-48 w-full object-cover"
            />
          ) : (
            <div className="flex h-48 items-center justify-center bg-emerald-100 text-5xl font-bold text-emerald-800" aria-hidden="true">
              {merchants.shopName?.[0]?.toUpperCase() ?? 'O'}
            </div>
          )}
          <div className="p-5">
            <h3 className="text-lg font-semibold text-slate-900">{merchants.shopName}</h3>
            <p className="mt-1 text-sm text-slate-600">{merchants.district}, {merchants.state}</p>
            <p className="mt-3 text-sm font-medium text-emerald-800">
              {merchants.rating > 0
                ? `${merchants.rating.toFixed(1)} · ${merchants.totalReviews} reviews`
                : 'New orchardist'}
            </p>
          </div>
        </article>
                </Link>
                </>
            ))}
        </div>
        </div>
    )
}
