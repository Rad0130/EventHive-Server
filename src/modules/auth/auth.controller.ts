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
                statusCode:201,
                success:true,
                message:"User registered successfully",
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


const loginController=async(req:Request, res:Response)=>{
    try {
        const result=await authService.authLogin(req.body);
        if(!result){
            return sendResponse(res,{
                statusCode:401,
                success:false,
                message:"invalid email or password"
            })
        }
        sendResponse(res,{
            statusCode:200,
            success:true,
            message:"Login successful",
            data:result
        })
    } catch (error) {
        sendResponse(res,{
            statusCode:400,
            success:false,
            message:"validation failure",
        })
    }
}

export const authController={signupController, loginController};