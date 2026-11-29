import { pool } from "../../config/db";
import bcrypt from "bcryptjs"
import type { Iuser } from "./auth.interface";
import sendResponse from "../../utils/sendResponse";
import { response, type Response } from "express";
import jwt from "jsonwebtoken";
import config from "../../config/env";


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


const authLogin=async(payload:any)=>{
    const {email, password}=payload;
    const user=await pool.query(`SELECT * FROM users WHERE email=$1`,[email]);
    const matchPassword=await bcrypt.compare(password, user.rows[0].password);
    if(user.rows.length===0){
        return user.rows[0];
    }
    if(!matchPassword){
        return matchPassword;
    }
    const jwtPayLoad={
        id:user.rows[0].id,
        name:user.rows[0].name,
        email:user.rows[0].email,
        role:user.rows[0].role
    }

    const accessToken=jwt.sign(jwtPayLoad, config.jwt_secretKey, {expiresIn: "1h"});
    return {accessToken, user:user.rows[0]};
}

export const authService={authRegister, authLogin};