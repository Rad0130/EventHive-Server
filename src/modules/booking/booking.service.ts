import { pool } from "../../config/db";
import type { Ibooking } from "./booking.interface";


const insertBooking=async(payload:Ibooking,user_id:number)=>{

    const {event_id, tickets_booked, status}=payload;

    const event=await pool.query(`SELECT * FROM events WHERE id=$1`,[event_id]);

    if(event.rows.length===0){
        return "noEvent";
    };

    if(event.rows[0].organizer_id===user_id){
        return "organizer's_event";
    };

    if(new Date(event.rows[0].date) < new Date()){
        return "dateGone";
    };
    if(event.rows[0].available_seats < tickets_booked){
        return "insufficientSeat";
    };

    const attendee_id=user_id;
    const total_price = event.rows[0].price * tickets_booked;

    const new_available_seats=event.rows[0].available_seats-tickets_booked;

    await pool.query(`
        UPDATE events
        SET
        available_seats=$1
        WHERE id=$2
        `,[new_available_seats,event_id]);

    const result=await pool.query(`INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status) VALUES ($1,$2,$3,$4,COALESCE($5, 'confirmed')) RETURNING *`,
    [event_id, attendee_id, tickets_booked, total_price, status]    
    );
    return result;
};


const getAllBookings=async(user_id:number)=>{
    const result=await pool.query(`
        SELECT
        bookings.*,
        events.id AS event_id,
        events.title AS event_title,
        events.date AS event_date,
        events.location AS event_location
        FROM bookings
        INNER JOIN events
            ON bookings.event_id = events.id
        `);


    const formattedEvent=result.rows.filter(data=>data.attendee_id===user_id).map(data=>{
        const {id, event_id, event_title, event_date, event_location, attendee_id, updated_at, ...rest}=data
        return {
            id:id,   
            event:{
                id:data.event_id,
                title:data.event_title,
                date:data.event_date,
                location:data.event_location
            },
            ...rest       
        }
    })
    return formattedEvent;
}

const cancelBooking=async(id:string, user_id:number)=>{
    const booking=await pool.query(`SELECT * FROM bookings WHERE id=$1`,[id]);

    if(booking.rows.length===0){
        return "notFound";
    }

    if(booking.rows[0].attendee_id!=user_id){
        return "notBelong";
    }

    if(booking.rows[0].status==="cancelled"){
        return "alreadyCancelled";
    }

    if(new Date(booking.rows[0].date) < new Date){
        return "datePassed";
    }

    const result=await pool.query(`
        UPDATE bookings
        SET
        status='cancelled'
        WHERE id=$1 RETURNING *
        `,[id]);
    
    const event=await pool.query(`SELECT * FROM events WHERE id=$1`,[booking.rows[0]. event_id]);

    const new_available_seats=event.rows[0].available_seats + booking.rows[0].tickets_booked;

    await pool.query(`
        UPDATE events
        SET
        available_seats=$1
        WHERE id=$2
        `, [new_available_seats, event.rows[0].id]);
    
    return result;
}

export const bookingService={insertBooking,getAllBookings,cancelBooking};