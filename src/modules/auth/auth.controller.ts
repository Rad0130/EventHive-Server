import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";


const signupController=async(req:Request, res:Response)=>{
    try {
        const result=await authService.authRegister(req.body);
        if(!result){
            sendResponse(res,{
            statusCode:409,
            success:false,
            message:"email already registered",
        })
        }
        else{
            sendResponse(res,{
                statusCode:200,
                success:true,
                message:"User is registered successfully",
                data:result.rows[0]
            })
        }
        
        
    } catch (error:any) {
        sendResponse(res,{
        statusCode:400,
        success:false,
        message:"validation failure",
        error:error
    })
    }
}

export const authController={signupController};