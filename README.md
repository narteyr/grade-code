# Grade Code

AI-powered automated grading system for programming assignments, designed for teaching assistants.

## 🚀 Features

- **Assignment Management**: Create assignments with detailed rubrics and automated test cases
- **AI-Assisted Grading**: Leverage Claude AI to analyze student code and provide feedback
- **Code Execution**: Run student code safely with automated test cases (Python, Java, C++, JavaScript)
- **Gradescope-Inspired UI**: Familiar interface for TAs with code viewer, rubric, and student navigation
- **Dark/Light Mode**: Modern, elegant interface with theme support
- **Batch Grading**: Grade all students for an assignment with one click

## 📁 Project Structure

```
grade-code/
├── frontend/          # Next.js 16 + TypeScript
│   ├── app/           # App router pages
│   ├── components/    # React components (shadcn/ui)
│   └── lib/           # API client & utilities
│
└── backend/           # Express + TypeScript API
    ├── src/
    │   ├── routes/    # API endpoints
    │   ├── services/  # Business logic
    │   └── lib/       # Prisma client
    └── prisma/        # Database schema
```

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Code Editor**: Monaco Editor
- **Fonts**: Inter (UI), JetBrains Mono (code)

### Backend
- **Runtime**: Node.js
- **Framework**: Express
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **AI**: Anthropic Claude API
- **Code Execution**: Judge0 API (MVP) → Docker (production)

## 📋 Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 14.x
- **npm** >= 9.x

## 🔧 Setup Instructions

### 1. Clone the repository

```bash
cd /path/to/grade-code
```

### 2. Set up PostgreSQL

```bash
# Install PostgreSQL (if not already installed)
# macOS
brew install postgresql@16
brew services start postgresql@16

# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Create database
createdb grade_code
```

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Edit .env with your credentials:
# - DATABASE_URL: Your PostgreSQL connection string
# - ANTHROPIC_API_KEY: Your Claude API key (get from https://console.anthropic.com/)
# - JUDGE0_API_KEY: (Optional) For code execution

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Start development server
npm run dev
```

Backend will run on `http://localhost:3001`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local for API URL (optional, defaults to localhost:3001)
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local

# Start development server
npm run dev
```

Frontend will run on `http://localhost:3000`

## 🎯 Getting Started

### 1. Create a Course

First, you need to create a course. You can do this via API:

```bash
curl -X POST http://localhost:3001/api/courses \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Data Structures",
    "code": "CS201",
    "semester": "Fall 2024"
  }'
```

### 2. Create an Assignment

1. Navigate to `http://localhost:3000/assignments`
2. Click "New Assignment"
3. Fill in:
   - **Basic Info**: Title, description, language, due date, total points
   - **Rubric**: Define grading criteria (e.g., Correctness, Style, Efficiency)
   - **Test Cases**: Add automated tests with input/output examples
4. Click "Create Assignment"

### 3. Upload Student Submissions

(Coming soon - currently in development)

### 4. Grade Submissions

(Coming soon - AI grading interface in development)

## 🔑 API Endpoints

### Courses
- `GET /api/courses` - List all courses
- `GET /api/courses/:id` - Get course details
- `POST /api/courses` - Create course
- `PUT /api/courses/:id` - Update course
- `DELETE /api/courses/:id` - Delete course

### Assignments
- `GET /api/assignments` - List all assignments
- `GET /api/assignments/:id` - Get assignment with rubric and test cases
- `POST /api/assignments` - Create assignment
- `PUT /api/assignments/:id` - Update assignment
- `DELETE /api/assignments/:id` - Delete assignment

## 📝 Database Schema

Key models:
- **Course**: Courses and semesters
- **Student**: Student information
- **Assignment**: Programming assignments with metadata
- **Rubric**: Grading criteria for assignments
- **TestCase**: Automated test cases
- **Submission**: Student code submissions
- **Grade**: AI-generated grades with feedback

See `backend/prisma/schema.prisma` for complete schema.

## 🎨 UI Components

Built with shadcn/ui:
- Cards, Buttons, Badges
- Forms (Input, Select, Textarea, Label)
- Tabs for multi-step forms
- Resizable panels for code viewing
- Theme toggle (dark/light mode)

## 🚧 Roadmap

**Current Status**: ✅ Assignment Management Complete

**Next Steps**:
1. ✅ Assignment creation with rubric & test cases
2. 🔄 Student submission upload (zip files)
3. 🔄 Monaco code viewer integration
4. 🔄 Gradescope-style grading interface
5. 🔄 AI grading with Claude API
6. 🔄 Code execution with Judge0/Docker
7. ⏳ Manual grade override
8. ⏳ Batch grading
9. ⏳ Export grades (CSV/Gradescope format)
10. ⏳ JavaCV support for advanced assignments

## 🤝 Contributing

This is a teaching assistant tool. Contributions welcome!

## 📄 License

MIT License - See LICENSE file for details

## 🐛 Troubleshooting

### Database connection errors
- Ensure PostgreSQL is running: `pg_isready`
- Check DATABASE_URL in `backend/.env`
- Verify database exists: `psql -l | grep grade_code`

### Frontend/Backend not connecting
- Verify backend is running on port 3001
- Check CORS settings in `backend/src/index.ts`
- Ensure NEXT_PUBLIC_API_URL is correct

### Monaco Editor not loading
- Check browser console for errors
- Ensure `@monaco-editor/react` is installed
- Clear Next.js cache: `rm -rf frontend/.next`

## 📧 Support

For issues or questions, create an issue on GitHub.

---

**Built with ❤️ for Teaching Assistants**
