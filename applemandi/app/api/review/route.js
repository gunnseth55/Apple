import { NextResponse } from "next/server";
import Review from "@/models/Review";
import Merchant from "@/models/Merchant";
import { connectToDatabase } from "@/lib/mongodb";
import { toApiObject } from "@/lib/mongo-json";

export async function POST(request){
    try{
        await connectToDatabase();
        const body = await request.json();
        const { merchantId, rating, comment } = body;
        const reviewerName = typeof body.reviewerName === 'string' && body.reviewerName.trim()
          ? body.reviewerName.trim()
          : 'Marketplace visitor';
          if (
            typeof merchantId !== "string" ||
            (body.reviewerName !== undefined && typeof body.reviewerName !== "string") ||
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
            comment: comment.trim(),
        });
         const [summary] = await Review.aggregate([
            { $match: { merchantId } },
            { $group: { _id: '$merchantId', averageRating: { $avg: '$rating' }, totalReviews: { $sum: 1 } } },
         ]);
         const updatedMerchant = await Merchant.findByIdAndUpdate(merchantId, {
            $set: {
                rating: Math.round(summary.averageRating * 10) / 10,
                totalReviews: summary.totalReviews,
            },
         }, { new: true });
         return NextResponse.json(
            {
                message: "Review added successfully",
                data: {
                    review: toApiObject(review),
                    rating: updatedMerchant.rating,
                    totalReviews: updatedMerchant.totalReviews,
                },
            },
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
