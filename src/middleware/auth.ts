import type { NextFunction, Request, Response } from "express";
import type { role } from "../types";
import sendResponse from "../utils/sendResponse";
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from "../config/env";
import { pool } from "../config/db";


const auth=(...roles:role[])=>{

    return async (req:Request,res:Response,next:NextFunction)=>{
        try {
            const token=req.headers.authorization as string;
            if(!token){
                sendResponse(res,{
                    statusCode:401,
                    success:false,
                    message:"missing token"
                })
            }

            const decode= jwt.verify(token, config.jwt_secretKey) as JwtPayload;

            const user=await pool.query(`SELECT * FROM users WHERE email=$1`,[decode.email]);

            if(user.rowCount===0){
                sendResponse(res,{
                    statusCode:404,
                    success:false,
                    message:"user not found!" 
                })
            }

            if(roles.length && !roles.includes(user.rows[0].role)){
                sendResponse(res,{
                    statusCode:403,
                    success:false,
                    message:"caller is not an organizer" 
                })
            }

            req.user=decode;
            next();
        } catch (error) {
            sendResponse(res,{
                    statusCode:401,
                    success:false,
                    message:"invalid token" 
                })
        }
    }
}

export default auth;