import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Review from "@/models/Review";
import Merchant from "@/models/Merchant";
import connectDB from "@/lib/mongodb";

export async function POST(request:Request){
    try{
        await connectDB();
        const body=await request.json()
          const {
            merchantId,
            reviewerName,
            rating,
            comment
        } = body;
          if (
            !mongoose.isValidObjectId(merchantId) ||
            typeof reviewerName !== "string" ||
            !reviewerName.trim() ||
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5 ||
            typeof comment !== "string" ||
            !comment.trim() ||
            comment.length > 1000
        ) {
            return NextResponse.json(
                { error: "Invalid review data" },
                { status: 400 }
            );
        }
         const merchant = await Merchant.findById(merchantId);

        if (!merchant) {
            return NextResponse.json(
                { error: "Merchant not found" },
                { status: 404 }
            );
        }
         const review = await Review.create({
            merchantId,
            reviewerName,
            rating,
            comment
        });
         return NextResponse.json(
            { message: "Review added successfully", review },
            { status: 201 }
        );

    }catch(error){
         console.error(error);

        return NextResponse.json(
            { error: "Failed to add review" },
            { status: 500 }
        );
    }
}