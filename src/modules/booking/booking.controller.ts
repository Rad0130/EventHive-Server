import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";


const bookTicket=async(req:Request,res:Response)=>{
    try {
        const user_id=req.user?.id;
        const result=await bookingService.insertBooking(req.body,user_id);

        if(result==="noEvent"){
            return sendResponse(res,{
                    statusCode:404,
                    success:false,
                    message:"event not found",
                }) 
        }

        if(result==="organizer's_event"){
            return sendResponse(res,{
                    statusCode:403,
                    success:false,
                    message:"organizer booking own event",
                })
        }

        if(result==="dateGone"){
            return sendResponse(res,{
                    statusCode:400,
                    success:false,
                    message:"event already passed",
                })
        }

        if(result==="insufficientSeat"){
            return sendResponse(res,{
                    statusCode:400,
                    success:false,
                    message:"insufficient seats",
                })
        }

        sendResponse(res,{
            statusCode:201,
            success:true,
            message:"Tickets booked successfully",
            data:result.rows[0]
        });
        
    } catch (error) {
        sendResponse(res,{
            statusCode:400,
            success:false,
            message:"validation failure",
        })       
    }
}


const allBookings=async(req:Request,res:Response)=>{
    try {
        const result=await bookingService.getAllBookings();
        sendResponse(res,{
            statusCode:200,
            success:true,
            message:"Bookings retrieved successfully",
            data:result
        });
        
    } catch (error) {
       sendResponse(res,{
            statusCode:400,
            success:false,
            message:"validation failure",
        })  
    }
};

export const bookingController={bookTicket, allBookings};