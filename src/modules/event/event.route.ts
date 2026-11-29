import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";
import { user_Role } from "../../types";

const router=Router();

router.post('/', auth(user_Role.organizer), eventController.createEvent);
router.get('/', eventController.getAllEvents);
router.get('/:id', eventController.getOneEvent);

export const eventRoute=router;