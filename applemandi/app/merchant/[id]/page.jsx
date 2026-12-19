'use client';
import { useParams} from 'next/navigation';
import {useEffect, useState} from 'react';
import Image from "next/image";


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
         <main className="p-6 ">
          <div className='flex justify-center py-10 px-10 rounded-xl bg-gradient-to-br from-gr-500 via-gray-600 to-gray-700 bg-gray-700/20 '>
            <div className='flex-col  '>
               <Image
              src={merchant.profileImageUrl}
              alt={`${merchant.shopName} orchard`}
              width={200}
              height={200}
              
              className= "rounded-full object-cover aspect-square border-2 border-amber-100"
            />
            <h1 className="text-3xl text-amber-50 font-bold">{merchant.shopName}</h1>
            <div className='bg-gray-500/50 py-2 px-6 rounded-2xl '><p className=' text-amber-50 '>{merchant.district}, {merchant.state}</p></div> 
             <p className='text-amber-50 '>
        {merchant.rating > 0
          ? `${merchant.rating.toFixed(1)} stars (${merchant.totalReviews} reviews)`
          : 'No reviews yet'}
      </p>

            <div>
              <button className='border-amber-100 border-2  text-amber-50  p-4 mt-4 rounded-2xl hover:bg-gray-900 hover:text-amber-50 cursor-pointer'>Contact Now!</button>
            </div>
           
            </div>
           
          </div>
      
     
      <div className='flex justify-center'>
        <h2 className="mt-8 text-xl font-semibold">Available Listings</h2>
      </div>
      
      {listings.length === 0 ? (
        <p className="mt-3">This merchant has no active listings yet.</p>
      ) : (
        <div className='flex justify-center'>
          <ul className="mt-3 space-y-3 w-3/4">
          {listings.map((listing) => (
            <>
            <li key={listing.id} className="rounded-lg border p-4 hover:border-2">
              <h3 className="font-semibold">{listing.variety}</h3>
              {(listing.market || listing.grade) && (
                <p className="text-sm text-gray-600">
                  {listing.market ? `Mandi: ${listing.market}` : ''}
                  {listing.market && listing.grade ? ' · ' : ''}
                  {listing.grade ? `Grade: ${listing.grade}` : ''}
                </p>
              )}
              <p>Available: {listing.quantity} {listing.unit}</p>
              <p>Price: ₹{listing.askingPricePerUnit} per {listing.unit}</p>
              <div className='border text-center ml-8 mr-8 hover:bg-gray-700 hover:text-amber-50 '>
              <button className='cursor-pointer '>Add</button>
            </div>
            </li>
            
            </>
          ))}
        </ul>
        </div>
      )}
       <div>
              <p className=' p-4 mt-4 rounded-2xl'>Add Reviews</p>
            </div>
    </main>
        </>
    )
}
