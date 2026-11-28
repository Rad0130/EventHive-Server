import type { NextFunction, Request, Response } from "express";
import type { role } from "../types";


const auth=(...roles:role[])=>{

    return async (req:Request,res:Response,next:NextFunction)=>{
        try {
            
        } catch (error) {
            next(error)
        }
    }
}