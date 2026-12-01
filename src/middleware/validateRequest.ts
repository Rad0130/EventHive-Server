import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import sendResponse from "../utils/sendResponse";



const validateRequest = (schema: z.ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            sendResponse(res,{
                statusCode:400,
                success: false,
                message: "At least one field is required to update",
            });
        }

        req.body = result.data;
        next();
    };
};

export default validateRequest;