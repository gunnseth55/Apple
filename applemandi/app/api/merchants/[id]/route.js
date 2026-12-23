import { NextResponse } from "next/server";
import {connectToDatabase} from "@/lib/mongodb";
import {toApiObject} from "@/lib/mongo-json";
import Merchant from "@/models/Merchant";
import User from "@/models/User";
import Listing from "@/models/Listing";
import Review from "@/models/Review";

export async function GET(_request, {params}){
    try{
        await connectToDatabase();
        const {id} =await params;
        const merchant= await Merchant.findById(id)
            .populate({ path: 'userId', select: 'name phone', model: User })
            .lean();
        if (!merchant){
            return NextResponse.json({error:'Merchant not found'}, {status: 404});
        }
        const listings= await Listing.find({ merchantId: id })
        .sort({createdAt: -1})
        .lean();
        const reviews = await Review.find({ merchantId: id })
        .sort({createdAt: -1})
        .limit(20)
        .lean();
        return NextResponse.json({
            data: {
            merchant: toApiObject(merchant),
            listings: listings.map(toApiObject),
            reviews: reviews.map(toApiObject),
            }, 
        })

    }catch(error){
         console.error('Merchant details fetch failed:', error);
    return NextResponse.json(
      { error: 'Unable to load merchant details.' },
      { status: 500 }
    );
    }
}
