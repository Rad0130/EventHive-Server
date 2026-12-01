import { z } from "zod";

const eventvalidateSchema=z.object({
    title:z.string().optional(),
    description:z.string().optional(),
    category:z.string().optional(),
    date:z.string().optional(),
    location:z.string().optional(),
    total_seats:z.number().optional(),
    price:z.number().optional()
}).refine((data)=>Object.keys(data).length>0);

export default eventvalidateSchema;