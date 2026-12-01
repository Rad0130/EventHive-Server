import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";
import { user_Role } from "../../types";
import validateRequest from "../../middleware/validateRequest";
import eventvalidateSchema from "../../middleware/event.validation";

const router=Router();

router.post('/', auth(user_Role.organizer), eventController.createEvent);
router.get('/', eventController.getAllEvents);
router.get('/:id', eventController.getOneEvent);
router.patch('/:id', auth(user_Role.organizer), validateRequest(eventvalidateSchema) ,eventController.patchEvent);

router.delete('/:id', auth(user_Role.organizer), eventController.deleteEvent);

export const eventRoute=router;