import events from "events";
import { pool } from "../../config/db";
import type { Ievent } from "./event.interface";


const insertEvent=async(payload:Ievent, organizer_id:number)=>{
    const {title, description, category, date, location, total_seats, price}=payload;
    const available_seats=total_seats;

    const result=await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING * 
        `, [title, description, category, date, location, total_seats, available_seats, price, organizer_id])
    return result;
};

const allEvents=async()=>{
    const result=await pool.query(`SELECT * FROM events`);
    return result;
}

const oneEvent=async(id:string)=>{
    const result=await pool.query(`
        SELECT
        events.*,
        users.id AS organizer_id,
        users.name AS organizer_name,
        users.email AS organizer_email
        FROM events
        INNER JOIN users
            ON events.organizer_id = users.id
        WHERE events.id=$1
        `, [id])

    const event=result.rows[0];
    const {created_at, updated_at, ...rest}=event;
    const eventWithOrganizerInfo={...rest,
        organizer:{
            id:event.organizer_id,
            name:event.organizer_name,
            email:event.organizer_email
        },
        created_at,
        updated_at
    }
    delete eventWithOrganizerInfo.organizer_name;
    delete eventWithOrganizerInfo.organizer_email;
    return eventWithOrganizerInfo;
}

const updateEvent=async(payload:Ievent, id:string, organizer_id:number)=>{
    const {title, description, category, date, location, total_seats, price}=payload;

    const event=await pool.query(`SELECT * FROM events WHERE id=$1`,[id])
    if(event.rows.length===0){
        return "notEvent";
    };
    if(event.rows[0].organizer_id!=organizer_id){
        return "notOwner";
    }

    const seats_booked=event.rows[0].total_seats - event.rows[0].available_seats;

    if(total_seats < seats_booked){
        return "belowSold";
    };

    const available_seats=total_seats-seats_booked;

    const result=await pool.query(`
            UPDATE events
            SET
            title=COALESCE($1, title),
            description=COALESCE($2, description),
            category=COALESCE($3, category),
            date=COALESCE($4, date),
            location=COALESCE($5, location),
            total_seats=COALESCE($6, total_seats),
            available_seats=COALESCE($7, available_seats),
            price=COALESCE($8, price),
            updated_at=NOW()
            WHERE id=$9 RETURNING *
        `, [title??null, description??null, category??null, date??null, location??null, total_seats??null, available_seats??null, price??null, id])

    return result;
}

const dropEvent=async(id:string, organizer_id:number)=>{
    const event=await pool.query(`SELECT * FROM events WHERE id=$1`,[id]);
    if(event.rows.length===0){
        return "notEvent";
    };
    if(event.rows[0].organizer_id!=organizer_id){
        return "notOwner";
    };

    const get_status=await pool.query(`
        SELECT
        events.*,
        bookings.status AS booking_status
        FROM events
        INNER JOIN bookings
            ON events.id = bookings.event_id
        WHERE events.id=$1 
        `,[id]);

    if(get_status.rows[0].booking_status ==="confirmed"){
        return "noCancel";
    };

    const result=await pool.query(`DELETE FROM events WHERE id=$1`,[id]);
    return result;
}


export const eventService={insertEvent,allEvents,oneEvent,updateEvent,dropEvent};