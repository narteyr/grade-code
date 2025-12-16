import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

// Get all students
router.get('/', async (req: Request, res: Response) => {
  try {
    const students = await prisma.student.findMany({
      include: {
        course: true,
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Get students by course
router.get('/course/:courseId', async (req: Request, res: Response) => {
  try {
    const { courseId } = req.params;

    const students = await prisma.student.findMany({
      where: { courseId },
      include: {
        course: true,
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Get single student
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        course: true,
        submissions: {
          include: {
            assignment: true,
            grade: true,
          },
        },
      },
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: 'Failed to fetch student' });
  }
});

// Create student
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, email, studentId, courseId } = req.body;

    const student = await prisma.student.create({
      data: {
        name,
        email,
        studentId,
        courseId,
      },
      include: {
        course: true,
      },
    });

    res.status(201).json(student);
  } catch (error) {
    console.error('Error creating student:', error);
    res.status(500).json({ error: 'Failed to create student' });
  }
});

// Bulk create students (CSV import)
router.post('/bulk', async (req: Request, res: Response) => {
  try {
    const { students } = req.body;

    const created = await prisma.student.createMany({
      data: students,
      skipDuplicates: true,
    });

    res.status(201).json({
      message: `Created ${created.count} students`,
      count: created.count,
    });
  } catch (error) {
    console.error('Error bulk creating students:', error);
    res.status(500).json({ error: 'Failed to create students' });
  }
});

// Update student
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, email, studentId, courseId } = req.body;

    const student = await prisma.student.update({
      where: { id },
      data: {
        name,
        email,
        studentId,
        courseId,
      },
      include: {
        course: true,
      },
    });

    res.json(student);
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ error: 'Failed to update student' });
  }
});

// Delete student
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.student.delete({
      where: { id },
    });

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

export default router;
