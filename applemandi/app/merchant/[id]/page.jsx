'use client';
import { useParams} from 'next/navigation';
import {useEffect, useState} from 'react';

export default function MerchantPage(){
    const {id}=useParams();
    const [merchant,setMerchant]=useState(null);
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(()=>{
        async function loadMerchant(){
            try{
                const response= await fetch(`/api/merchants/${id}`);
                const result=await response.json();
                 if (!response.ok) {
                  throw new Error(result.error || 'Could not load merchant.');
                }
                 setMerchant(result.data.merchant);
        setListings(result.data.listings);
            }catch(error){
                setError(error.message)
        }finally{
            setLoading(false);
        }
        }
        if (id) loadMerchant();
    }, [id]);

    if (loading) return <p>Loading merchant......</p>
    if(error) return <p>{error}</p>
    if(!merchant)return <p>Merchant not found.</p>
   return(
        <>
         <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold">{merchant.shopName}</h1>
      <p>{merchant.district}, {merchant.state}</p>
      <p>
        {merchant.rating > 0
          ? `${merchant.rating.toFixed(1)} stars (${merchant.totalReviews} reviews)`
          : 'No reviews yet'}
      </p>

      <h2 className="mt-8 text-xl font-semibold">Available apples</h2>

      {listings.length === 0 ? (
        <p className="mt-3">This merchant has no active listings yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {listings.map((listing) => (
            <li key={listing.id} className="rounded-lg border p-4">
              <h3 className="font-semibold">{listing.variety}</h3>
              <p>Available: {listing.quantity} {listing.unit}</p>
              <p>Price: ₹{listing.askingPricePerUnit} per {listing.unit}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
        </>
    )
}