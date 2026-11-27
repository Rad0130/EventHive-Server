import { Pool } from "pg";
import config from "./env";


const pool=new Pool({
    connectionString:config.connection_string
});

const initDB=async()=>{
    try {
        console.log("database connected");
    } catch (error) {
        console.log(error)
    }
}

export default initDB;

