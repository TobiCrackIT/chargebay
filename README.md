# ChargeBay 🔌⚡

A workplace EV charging bay booking system that allows employees to reserve charging slots for their electric vehicles.

## Features

### For Users
- 📅 **Calendar-based booking** - Calendly-style interface to view and book charging slots
- ⏰ **1-hour time slots** - Book up to 4 consecutive hours at a time
- 📊 **Weekly limits** - Maximum 3 bookings per week to ensure fair access
- 🔔 **Email reminders** - Receive notifications 30 minutes before your slot starts and 15 minutes before it ends
- ❌ **Easy cancellation** - Cancel bookings up to 1 hour before the start time
- 📱 **Real-time updates** - See live availability changes via WebSocket

### For Admins
- 👥 **User management** - Invite new users via email with role assignment
- 🅿️ **Bay management** - Create, edit, and deactivate charging bays
- ⏲️ **Operating hours** - Configure opening/closing times for each day
- 📈 **Booking overview** - View all bookings across the system

## Tech Stack

### Backend (`chargebay-api/`)
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript
- **Database**: PostgreSQL (Supabase)
- **ORM**: Drizzle ORM
- **Authentication**: Passport.js with JWT (14-day expiry)
- **Real-time**: Socket.io
- **Email**: Resend
- **Scheduling**: node-cron

### Frontend (`chargebay-web/`)
- **Framework**: React 19 with Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **State Management**: TanStack Query (React Query)
- **Forms**: React Hook Form + Zod
- **Calendar**: FullCalendar
- **Routing**: React Router v7
- **Real-time**: Socket.io Client

## Project Structure

```
chargebay/
├── chargebay-api/          # Backend API
│   ├── src/
│   │   ├── config/         # Environment, passport, socket.io config
│   │   ├── controllers/    # Route handlers
│   │   ├── db/             # Database schema and migrations
│   │   ├── jobs/           # Scheduled tasks (reminders)
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── routes/         # API route definitions
│   │   ├── services/       # Business logic
│   │   └── validators/     # Zod schemas
│   └── postman/            # API documentation
│
├── chargebay-web/          # Frontend application
│   ├── src/
│   │   ├── api/            # Axios client and endpoints
│   │   ├── components/     # UI and layout components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utility functions
│   │   ├── pages/          # Page components
│   │   └── types/          # TypeScript interfaces
│   └── public/
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- PostgreSQL database (or Supabase account)
- Resend account for email sending

### Backend Setup

1. Navigate to the API directory:
   ```bash
   cd chargebay-api
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```env
   NODE_ENV=development
   PORT=3001
   
   # Database
   DATABASE_URL=postgresql://user:password@host:5432/chargebay
   
   # JWT
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRES_IN=14d
   
   # Resend (Email)
   RESEND_API_KEY=re_xxxxxxxxxxxx
   FROM_EMAIL=noreply@yourdomain.com
   
   # Frontend URL (for CORS and email links)
   FRONTEND_URL=http://localhost:5173
   ```

4. Push the database schema:
   ```bash
   npm run db:push
   ```

5. (Optional) Seed the database with sample data:
   ```bash
   npm run db:seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

The API will be running at `http://localhost:3001`

### Frontend Setup

1. Navigate to the web directory:
   ```bash
   cd chargebay-web
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```env
   VITE_API_URL=http://localhost:3001/api
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The app will be running at `http://localhost:5173`

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/register` | Register with invitation token |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/invite` | Send invitation (admin only) |
| GET | `/api/auth/invite/:token` | Validate invitation token |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users (admin only) |
| PATCH | `/api/users/:id` | Update user (admin only) |
| DELETE | `/api/users/:id` | Delete user (admin only) |

### Charging Bays
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bays` | List all charging bays |
| POST | `/api/bays` | Create bay (admin only) |
| PATCH | `/api/bays/:id` | Update bay (admin only) |
| DELETE | `/api/bays/:id` | Delete bay (admin only) |
| GET | `/api/bays/:id/hours` | Get operating hours |
| PUT | `/api/bays/:id/hours` | Set operating hours (admin only) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings/availability` | Get available slots |
| GET | `/api/bookings/me` | Get my bookings |
| GET | `/api/bookings` | Get all bookings (admin only) |
| POST | `/api/bookings` | Create booking |
| DELETE | `/api/bookings/:id` | Cancel booking |

## Business Rules

- **Slot duration**: 1 hour fixed slots
- **Maximum consecutive booking**: 4 hours
- **Weekly booking limit**: 3 bookings per user
- **Advance booking window**: Up to 7 days in advance
- **Cancellation policy**: Must cancel at least 1 hour before start time
- **Email reminders**: 30 minutes before start, 15 minutes before end
- **Timezone**: All times are in UK timezone (Europe/London)

## Deployment

### Backend (Render)
1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Set the root directory to `chargebay-api`
4. Set build command: `npm install && npm run build`
5. Set start command: `npm start`
6. Add environment variables

### Frontend (Vercel)
1. Import your GitHub repository
2. Set the root directory to `chargebay-web`
3. Vercel will auto-detect Vite settings
4. Add `VITE_API_URL` environment variable pointing to your backend

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
