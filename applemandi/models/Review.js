import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const reviewSchema=new mongoose.Schema(
    {
        merchantId:{
            type:mongoose.Schema.Types.ObjectId,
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
export default mongoose.models.Review||
mongoose.model("Review",reviewSchema)