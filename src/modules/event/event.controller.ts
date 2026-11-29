import type { Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";


const createEvent=async(req:Request, res:Response)=>{
    const organizer_id=req.user?.id
    const result=await eventService.insertEvent(req.body, organizer_id);
    sendResponse(res,{
        statusCode:200,
        success:true,
        message:"Event created successfully",
        data:result.rows[0]
    })
    try {
        
    } catch (error) {
        sendResponse(res,{
        statusCode:400,
        success:false,
        message:"validation failure",
    })
    }
};

export const eventController={createEvent};