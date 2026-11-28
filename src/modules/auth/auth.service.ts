import { pool } from "../../config/db";
import bcrypt from "bcryptjs"
import type { Iuser } from "./auth.interface";


const authRegister=async(payload:Iuser)=>{
    const {name,email,password,role}=payload;
    
    const user=await pool.query(`SELECT * FROM users WHERE email=$1`,[email]);
    if(user.rowCount && user.rowCount>0){
        return false;
    }
    const hashPassword=await bcrypt.hash(password, 10);
    const result=await pool.query(`
        INSERT INTO users (name,email,password,role) VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `,[name, email, hashPassword, role]);
    delete(result.rows[0].password);
    return result
}

export const authService={authRegister};