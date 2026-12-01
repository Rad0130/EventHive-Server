import type { Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";


const createEvent=async(req:Request, res:Response)=>{
    const organizer_id=req.user?.id
    const result=await eventService.insertEvent(req.body, organizer_id);
    sendResponse(res,{
        statusCode:201,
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

const getAllEvents=async(req:Request,res:Response)=>{
    try {
       const result=await eventService.allEvents();
       sendResponse(res,{
        statusCode:201,
        success:true,
        message:"Events retrieved successfully",
        data:result.rows
    })
    } catch (error) {
        sendResponse(res,{
        statusCode:400,
        success:false,
        message:"validation failure",
    })
    }
}

const getOneEvent=async(req:Request,res:Response)=>{
    try {
        const {id}=req.params;
        if(!Number.isInteger(Number(id)) || Number(id)<0){
            sendResponse(res,{
                statusCode:400,
                success:false,
                message:"invalid id",
            }) 
        } 
        const result=await eventService.oneEvent(id as string);
        if(!result){
            sendResponse(res,{
                statusCode:404,
                success:false,
                message:"event not found",
            }) 
        }
        sendResponse(res,{
            statusCode:201,
            success:true,
            message:"Event retrieved successfully",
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


const patchEvent=async(req:Request,res:Response)=>{
    try {
        const {id}=req.params;
        const organizer_id=req.user?.id;
        const result=await eventService.updateEvent(req.body,id as string, organizer_id);
        if(result==="notEvent"){
            return sendResponse(res,{
            statusCode:404,
            success:false,
            message:"event not found",
        })
        }
        if(result==="notOwner"){
            return sendResponse(res,{
            statusCode:403,
            success:false,
            message:"not the owner",
        })
        }

        if(result==="belowSold"){
            return sendResponse(res,{
            statusCode:400,
            success:false,
            message:"total_seats below tickets sold",
        })
        }
        sendResponse(res,{
            statusCode:200,
            success:true,
            message:"Event updated successfully",
            data:result.rows[0]
        }) 
    } catch (error) {
        sendResponse(res,{
        statusCode:400,
        success:false,
        message:"validation failure",
    })
    }
}

const deleteEvent=async(req:Request,res:Response)=>{
    try {
        const {id}=req.params;
        const organizer_id=req.user?.id;
        const result=await eventService.dropEvent(id as string, organizer_id); 
        if(result==="notEvent"){
            return sendResponse(res,{
            statusCode:404,
            success:false,
            message:"event not found",
        })
        }
        if(result==="notOwner"){
            return sendResponse(res,{
            statusCode:403,
            success:false,
            message:"not the owner",
        })
        }
        if(result==="noCancel"){
            return sendResponse(res,{
            statusCode:400,
            success:false,
            message:"event has confirmed bookings",
        })
        }
        sendResponse(res,{
            statusCode:200,
            success:true,
            message:"Event deleted successfully",
            data:null
        }) 
    } catch (error) {
        sendResponse(res,{
        statusCode:400,
        success:false,
        message:"validation failure",
    })
    }
}

export const eventController={createEvent,getAllEvents,getOneEvent,patchEvent,deleteEvent};