import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const reviewSchema=new mongoose.Schema(
    {
        merchantId:{
            type:String,
            ref:"Merchant",
            required:true,
            index:true ,
        },
        reviewerName:{
            type: String,
            required: true
        },
         rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: Number.isInteger
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        }
    },
    {
        timestamps:true
    }
);
if (mongoose.models.Review && mongoose.models.Review.schema.path('merchantId')?.instance !== 'String') {
    mongoose.deleteModel('Review');
}

export default mongoose.models.Review || mongoose.model('Review', reviewSchema);
