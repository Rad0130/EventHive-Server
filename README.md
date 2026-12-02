# EventHive – Event & Ticket Booking Platform

A RESTful backend API for managing community events, booking tickets, and handling event organizers.

## Live Deployment

**Live URL:** `https://event-hive-ten-murex.vercel.app`

## Technologies

- Node.js 22+
- TypeScript
- Express.js 5
- PostgreSQL (`pg`)
- JWT Authentication
- bcrypt
- Zod

## Features

- User registration and login
- Role-based access control (`attendee`, `organizer`)
- Create, update, and delete events
- Search and browse events
- Book and cancel tickets
- Automatic seat availability management
- Booking history
- Centralized error handling

## Installation & Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Rad0130/EventHive-Server.git
   cd EventHive-Server
   ```

2. Install dependencies: npm install

3. Create a `.env` file using the following example:

   PORT=5000
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=your_jwt_secret
   JWT_EXPIRES_IN=7d

4. Create the PostgreSQL database and tables according to the database schema.

5. Start the development server:npm run dev

## API Documentation

**Base URL:** `/api/v1`

Protected routes require an `Authorization` header:

```http
Authorization:<JWT_TOKEN>
```

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/signup` | Public | Register a user |
| POST | `/auth/login` | Public | Log in and receive a JWT |

**Signup request:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional and defaults to `attendee`.

**Login request:**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/events` | Organizer | Create an event |
| GET | `/events` | Public | Get all events |
| GET | `/events?search=TypeScript` | Public | Search events |
| GET | `/events/:id` | Public | Get a single event |
| PATCH | `/events/:id` | Event owner | Update an event |
| DELETE | `/events/:id` | Event owner | Delete an event |

**Create event request:**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A deep dive into TypeScript.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Update event request:** At least one field is required.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/bookings` | Authenticated | Book event tickets |
| GET | `/bookings` | Authenticated | Get own bookings |
| PATCH | `/bookings/:id/cancel` | Booking owner | Cancel a booking |

**Book tickets request:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

### Response Format

**Success response:**

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Error response:**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": []
}
```

### HTTP Status Codes

| Status | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Validation or business-rule error |
| 401 | Missing or invalid token |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Conflict |
| 500 | Internal server error |

## Business Rules

- New users are assigned the `attendee` role by default.
- Only organizers can manage their own events.
- Organizers cannot book tickets for their own events.
- Events cannot be booked or cancelled after they have started.
- Available seats are updated automatically during booking and cancellation.
- Events cannot be deleted if they have confirmed bookings.
- Event capacity cannot be lower than tickets already sold.
- Cancelled bookings remain in booking history.

Each module follows a layered structure:

`Route → Controller → Service → Repository`

## Technical Interview Video

**Video Link:** `https://drive.google.com/file/d/1RfeiYKzGb41i9OZUEvC3Cf_r2zuKk2Cl/view?usp=sharing`