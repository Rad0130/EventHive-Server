import { pool } from "../../config/db";


const insertEvent=async(payload:any, organizer_id:number)=>{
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
    // const result=await pool.query(`SELECT * FROM events WHERE id=${id}`);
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


export const eventService={insertEvent,allEvents,oneEvent};