import { pool } from "../../config/db";


const insertEvent=async(payload:any, organizer_id:number)=>{
    const {title, description, category, date, location, total_seats, price}=payload;
    const available_seats=total_seats;

    const result=await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING * 
        `, [title, description, category, date, location, total_seats, available_seats, price, organizer_id])
    return result;
};


export const eventService={insertEvent};