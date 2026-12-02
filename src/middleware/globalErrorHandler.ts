import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";

const globalErrorhandler=(err:any, req:Request, res:Response, next:NextFunction) => {
  console.error(err.stack); // Log the error

  sendResponse(res,{
    statusCode:500,
    success: false,
    message: err.message || "Internal Server Error",
  });
}

export default globalErrorhandler;