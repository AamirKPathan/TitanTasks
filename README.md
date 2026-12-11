# TitanTasks

**Task Management & Engineering Journals for FRC Team 5719 – Pink Titans**

TitanTasks is a web-based task management and engineering journal platform built to help FRC Team 5719 organize team activities, delegate responsibilities, track progress, and document engineering work.

**Production:** https://titantasks-production.vercel.app/

---

## Features

### User Accounts & Permissions
- User registration with administrator approval.
- Secure authentication using Supabase.
- Four permission levels:
  - **Admin** – Full administrative access.
  - **Mentor** – Create and manage team tasks.
  - **Senior** – Delegate subtasks to members.
  - **Member** – View assigned tasks and submit journals.
- Users can hold multiple permission roles.
- Department assignments:
  - Mechanical
  - Business
  - Electrical
  - Programming

### Task Management
- Create and assign tasks to multiple team members.
- Delegate work through parent tasks and subtasks.
- Set task priorities and deadlines.
- Track task statuses:
  - Not Started
  - In Progress
  - Blocked
  - Completed
- View assignment and delegation history.
- Filter and search tasks.
- Identify overdue tasks.

### Engineering Journals
- Submit journal entries linked to assigned tasks.
- Automatically record the submission date and member.
- Record time spent on each task.
- Require a minimum of 100 words per entry.
- Require at least two images per submission.
- Automatically submit validated entries without manual approval.

### Journal Archive
- Browse submitted engineering journals.
- View journal text, images, submission dates, and time spent.
- Administrators can delete journal entries.
- Export journal entries into a combined PDF archive.
- Support multiple A4 pages per entry, with each journal beginning on a new page.

### Administrative Dashboard
- View active team tasks in a centralized table.
- Monitor assignees, departments, priorities, deadlines, and statuses.
- Track whether assigned members have submitted journals.
- Manage users, account approvals, permission roles, and departments.

### Team Directory
- Browse active team members.
- Search by name, role, or department.
- Filter members by department.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Web application framework |
| TypeScript | Type-safe development |
| React | User interface |
| Tailwind CSS | Styling |
| Supabase | Authentication, PostgreSQL database, and file storage |
| jsPDF | PDF journal archive generation |
| Lucide React | Icons |
| Vercel | Production hosting |

---

## Getting Started

### Prerequisites

- Node.js
- npm
- A Supabase project

### Installation

Clone the repository:

```bash
git clone https://github.com/AamirKPathan/TitanTasks.git
```

Navigate to the application directory:

```bash
cd TitanTasks/titantasks-temp
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the `titantasks-temp` directory.

Add your Supabase configuration:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Do not commit `.env.local` or expose secret/service-role keys.

### Run Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

To create a production build:

```bash
npm run build
```

---

## Deployment

TitanTasks is deployed using Vercel.

- **Production URL:** https://titantasks-production.vercel.app/
- **Repository:** https://github.com/AamirKPathan/TitanTasks
- **Framework:** Next.js
- **Root Directory:** `titantasks-temp`

Configure the Supabase environment variables in Vercel before deploying.

---

## Security

TitanTasks uses Supabase authentication, PostgreSQL Row Level Security (RLS), and server-side database functions to enforce access permissions.

Key security measures include:

- Administrator approval for new accounts.
- Role-based authorization.
- Server-side permission checks.
- Restricted database access through RLS.
- Private journal image storage.
- Controlled journal deletion and file management.

---

## Project Information

**Project:** TitanTasks  
**Organization:** FRC Team 5719 – Pink Titans  
**School:** David and Mary Thomson Collegiate Institute  
**Website:** https://www.pinktitans.ca/

Built to improve collaboration, accountability, and engineering documentation within the Pink Titans robotics team.