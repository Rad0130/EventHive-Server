import express, { type Application, type Request, type Response } from "express"
import sendResponse from "./utils/sendResponse";
import { authRoute } from "./modules/auth/auth.route";
const app:Application=express();

app.use(express.json());

app.use('/api/v1/auth', authRoute);

app.get('/', (req:Request,res:Response)=>{
    sendResponse(res,{
        statusCode:200,
        success:true,
        message:"This is the root",
    })
})

export default app;