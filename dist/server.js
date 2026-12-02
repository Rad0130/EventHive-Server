
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secretKey: process.env.JWT_SECRET,
  jwt_expiresIn: process.env.JWT_EXPIRES_IN
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(30) DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
            location TEXT NOT NULL,
            total_seats INT NOT NULL CHECK (total_seats>0),
            available_seats INT NOT NULL CHECK (available_seats>=0 AND available_seats<=total_seats),
            price NUMERIC(10,2) NOT NULL CHECK (price>=0),
            organizer_id INT NOT NULL REFERENCES users(id),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL REFERENCES users(id),
            tickets_booked INT NOT NULL CHECK (tickets_booked>0),
            total_price NUMERIC(10,2) NOT NULL,
            status VARCHAR(255) DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW() 
            )
            `);
    console.log("database connected");
  } catch (error) {
    console.log(error);
  }
};
var db_default = initDB;

// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
var authRegister = async (payload) => {
  const { name, email, password, role } = payload;
  const user = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
  if (user.rowCount && user.rowCount > 0) {
    return false;
  }
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(`
        INSERT INTO users (name,email,password,role) VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPassword, role]);
  delete result.rows[0].password;
  return result;
};
var authLogin = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
  const matchPassword = await bcrypt.compare(password, user.rows[0].password);
  if (user.rows.length === 0) {
    return user.rows[0];
  }
  if (!matchPassword) {
    return matchPassword;
  }
  const jwtPayLoad = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  const accessToken = jwt.sign(jwtPayLoad, env_default.jwt_secretKey, { expiresIn: env_default.jwt_expiresIn });
  return { accessToken, user: user.rows[0] };
};
var authService = { authRegister, authLogin };

// src/modules/auth/auth.controller.ts
var signupController = async (req, res) => {
  try {
    const result = await authService.authRegister(req.body);
    if (!result) {
      sendResponse_default(res, {
        statusCode: 409,
        success: false,
        message: "email already registered"
      });
    } else {
      sendResponse_default(res, {
        statusCode: 201,
        success: true,
        message: "User registered successfully",
        data: result.rows[0]
      });
    }
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure",
      error
    });
  }
};
var loginController = async (req, res) => {
  try {
    const result = await authService.authLogin(req.body);
    if (!result) {
      return sendResponse_default(res, {
        statusCode: 401,
        success: false,
        message: "invalid email or password"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var authController = { signupController, loginController };

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signupController);
router.post("/login", authController.loginController);
var authRoute = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var insertEvent = async (payload, organizer_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const available_seats = total_seats;
  const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING * 
        `, [title, description, category, date, location, total_seats, available_seats, price, organizer_id]);
  return result;
};
var allEvents = async () => {
  const result = await pool.query(`SELECT * FROM events`);
  return result;
};
var oneEvent = async (id) => {
  const result = await pool.query(`
        SELECT
        events.*,
        users.id AS organizer_id,
        users.name AS organizer_name,
        users.email AS organizer_email
        FROM events
        INNER JOIN users
            ON events.organizer_id = users.id
        WHERE events.id=$1
        `, [id]);
  const event = result.rows[0];
  const { created_at, updated_at, ...rest } = event;
  const eventWithOrganizerInfo = {
    ...rest,
    organizer: {
      id: event.organizer_id,
      name: event.organizer_name,
      email: event.organizer_email
    },
    created_at,
    updated_at
  };
  delete eventWithOrganizerInfo.organizer_name;
  delete eventWithOrganizerInfo.organizer_email;
  return eventWithOrganizerInfo;
};
var updateEvent = async (payload, id, organizer_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const event = await pool.query(`SELECT * FROM events WHERE id=$1`, [id]);
  if (event.rows.length === 0) {
    return "notEvent";
  }
  ;
  if (event.rows[0].organizer_id != organizer_id) {
    return "notOwner";
  }
  const seats_booked = event.rows[0].total_seats - event.rows[0].available_seats;
  if (total_seats < seats_booked) {
    return "belowSold";
  }
  ;
  const available_seats = total_seats - seats_booked;
  const result = await pool.query(`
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
        `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, total_seats ?? null, available_seats ?? null, price ?? null, id]);
  return result;
};
var dropEvent = async (id, organizer_id) => {
  const event = await pool.query(`SELECT * FROM events WHERE id=$1`, [id]);
  if (event.rows.length === 0) {
    return "notEvent";
  }
  ;
  if (event.rows[0].organizer_id != organizer_id) {
    return "notOwner";
  }
  ;
  const get_status = await pool.query(`
        SELECT
        events.*,
        bookings.status AS booking_status
        FROM events
        INNER JOIN bookings
            ON events.id = bookings.event_id
        WHERE events.id=$1 
        `, [id]);
  if (get_status.rows[0].booking_status === "confirmed") {
    return "noCancel";
  }
  ;
  const result = await pool.query(`DELETE FROM events WHERE id=$1`, [id]);
  return result;
};
var eventService = { insertEvent, allEvents, oneEvent, updateEvent, dropEvent };

// src/modules/event/event.controller.ts
var createEvent = async (req, res) => {
  const organizer_id = req.user?.id;
  const result = await eventService.insertEvent(req.body, organizer_id);
  sendResponse_default(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: result.rows[0]
  });
  try {
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventService.allEvents();
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var getOneEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!Number.isInteger(Number(id)) || Number(id) < 0) {
      sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "invalid id"
      });
    }
    const result = await eventService.oneEvent(id);
    if (!result) {
      sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "event not found"
      });
    }
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var patchEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const organizer_id = req.user?.id;
    const result = await eventService.updateEvent(req.body, id, organizer_id);
    if (result === "notEvent") {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "event not found"
      });
    }
    if (result === "notOwner") {
      return sendResponse_default(res, {
        statusCode: 403,
        success: false,
        message: "not the owner"
      });
    }
    if (result === "belowSold") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "total_seats below tickets sold"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const organizer_id = req.user?.id;
    const result = await eventService.dropEvent(id, organizer_id);
    if (result === "notEvent") {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "event not found"
      });
    }
    if (result === "notOwner") {
      return sendResponse_default(res, {
        statusCode: 403,
        success: false,
        message: "not the owner"
      });
    }
    if (result === "noCancel") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "event has confirmed bookings"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var eventController = { createEvent, getAllEvents, getOneEvent, patchEvent, deleteEvent };

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        sendResponse_default(res, {
          statusCode: 401,
          success: false,
          message: "missing token"
        });
      }
      const decode = jwt2.verify(token, env_default.jwt_secretKey);
      const user = await pool.query(`SELECT * FROM users WHERE email=$1`, [decode.email]);
      if (user.rowCount === 0) {
        sendResponse_default(res, {
          statusCode: 404,
          success: false,
          message: "user not found!"
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        sendResponse_default(res, {
          statusCode: 403,
          success: false,
          message: "caller is not an organizer"
        });
      }
      req.user = decode;
      next();
    } catch (error) {
      sendResponse_default(res, {
        statusCode: 401,
        success: false,
        message: "invalid token"
      });
    }
  };
};
var auth_default = auth;

// src/types/index.ts
var user_Role = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/middleware/validateRequest.ts
var validateRequest = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "At least one field is required to update"
      });
    }
    req.body = result.data;
    next();
  };
};
var validateRequest_default = validateRequest;

// src/middleware/event.validation.ts
import { z } from "zod";
var eventvalidateSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  date: z.string().optional(),
  location: z.string().optional(),
  total_seats: z.number().optional(),
  price: z.number().optional()
}).refine((data) => Object.keys(data).length > 0);
var event_validation_default = eventvalidateSchema;

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/", auth_default(user_Role.organizer), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getOneEvent);
router2.patch("/:id", auth_default(user_Role.organizer), validateRequest_default(event_validation_default), eventController.patchEvent);
router2.delete("/:id", auth_default(user_Role.organizer), eventController.deleteEvent);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var insertBooking = async (payload, user_id) => {
  const { event_id, tickets_booked, status } = payload;
  const event = await pool.query(`SELECT * FROM events WHERE id=$1`, [event_id]);
  if (event.rows.length === 0) {
    return "noEvent";
  }
  ;
  if (event.rows[0].organizer_id === user_id) {
    return "organizer's_event";
  }
  ;
  if (new Date(event.rows[0].date) < /* @__PURE__ */ new Date()) {
    return "dateGone";
  }
  ;
  if (event.rows[0].available_seats < tickets_booked) {
    return "insufficientSeat";
  }
  ;
  const attendee_id = user_id;
  const total_price = event.rows[0].price * tickets_booked;
  const new_available_seats = event.rows[0].available_seats - tickets_booked;
  await pool.query(`
        UPDATE events
        SET
        available_seats=$1
        WHERE id=$2
        `, [new_available_seats, event_id]);
  const result = await pool.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status) VALUES ($1,$2,$3,$4,COALESCE($5, 'confirmed')) RETURNING *`,
    [event_id, attendee_id, tickets_booked, total_price, status]
  );
  return result;
};
var getAllBookings = async (user_id) => {
  const result = await pool.query(`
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
  const formattedEvent = result.rows.filter((data) => data.attendee_id === user_id).map((data) => {
    const { id, event_id, event_title, event_date, event_location, attendee_id, updated_at, ...rest } = data;
    return {
      id,
      event: {
        id: data.event_id,
        title: data.event_title,
        date: data.event_date,
        location: data.event_location
      },
      ...rest
    };
  });
  return formattedEvent;
};
var cancelBooking = async (id, user_id) => {
  const booking = await pool.query(`SELECT * FROM bookings WHERE id=$1`, [id]);
  if (booking.rows.length === 0) {
    return "notFound";
  }
  if (booking.rows[0].attendee_id != user_id) {
    return "notBelong";
  }
  if (booking.rows[0].status === "cancelled") {
    return "alreadyCancelled";
  }
  if (new Date(booking.rows[0].date) < /* @__PURE__ */ new Date()) {
    return "datePassed";
  }
  const result = await pool.query(`
        UPDATE bookings
        SET
        status='cancelled'
        WHERE id=$1 RETURNING *
        `, [id]);
  const event = await pool.query(`SELECT * FROM events WHERE id=$1`, [booking.rows[0].event_id]);
  const new_available_seats = event.rows[0].available_seats + booking.rows[0].tickets_booked;
  await pool.query(`
        UPDATE events
        SET
        available_seats=$1
        WHERE id=$2
        `, [new_available_seats, event.rows[0].id]);
  return result;
};
var bookingService = { insertBooking, getAllBookings, cancelBooking };

// src/modules/booking/booking.controller.ts
var bookTicket = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const result = await bookingService.insertBooking(req.body, user_id);
    if (result === "noEvent") {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "event not found"
      });
    }
    if (result === "organizer's_event") {
      return sendResponse_default(res, {
        statusCode: 403,
        success: false,
        message: "organizer booking own event"
      });
    }
    if (result === "dateGone") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "event already passed"
      });
    }
    if (result === "insufficientSeat") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "insufficient seats"
      });
    }
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0]
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var allBookings = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const result = await bookingService.getAllBookings(user_id);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;
    const result = await bookingService.cancelBooking(id, user_id);
    if (result === "notFound") {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "booking not found"
      });
    }
    if (result === "notBelong") {
      return sendResponse_default(res, {
        statusCode: 403,
        success: false,
        message: "booking belongs to another user"
      });
    }
    if (result === "alreadyCancelled") {
      return sendResponse_default(res, {
        statusCode: 409,
        success: false,
        message: "already cancelled"
      });
    }
    if (result === "datePassed") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "event already passed"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0]
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 400,
      success: false,
      message: "validation failure"
    });
  }
};
var bookingController = { bookTicket, allBookings, deleteBooking };

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post("/", auth_default(user_Role.attendee, user_Role.organizer), bookingController.bookTicket);
router3.get("/", auth_default(user_Role.attendee, user_Role.organizer), bookingController.allBookings);
router3.patch("/:id/cancel", auth_default(user_Role.attendee, user_Role.organizer), bookingController.deleteBooking);
var bookingRoute = router3;

// src/middleware/globalErrorHandler.ts
var globalErrorhandler = (err, req, res, next) => {
  console.error(err.stack);
  sendResponse_default(res, {
    statusCode: 500,
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorhandler;

// src/app.ts
var app = express();
app.use(express.json());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (req, res) => {
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "This is the root"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  db_default();
  app_default.listen(env_default.port, () => {
    console.log(`Server is running on port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map