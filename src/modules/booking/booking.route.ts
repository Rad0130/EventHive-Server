import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";
import { user_Role } from "../../types";


const router=Router();

router.post('/', auth(user_Role.attendee, user_Role.organizer), bookingController.bookTicket);

router.get('/', auth(user_Role.attendee, user_Role.organizer), bookingController.allBookings);


export const bookingRoute=router;