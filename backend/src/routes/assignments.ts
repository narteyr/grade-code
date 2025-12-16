import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

// Get all assignments
router.get('/', async (req: Request, res: Response) => {
  try {
    const assignments = await prisma.assignment.findMany({
      include: {
        course: true,
        rubric: {
          include: {
            criteria: true,
          },
        },
        testCases: true,
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(assignments);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ error: 'Failed to fetch assignments' });
  }
});

// Get single assignment by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        course: true,
        rubric: {
          include: {
            criteria: {
              orderBy: {
                order: 'asc',
              },
            },
          },
        },
        testCases: {
          orderBy: {
            order: 'asc',
          },
        },
        submissions: {
          include: {
            student: true,
            grade: true,
          },
        },
      },
    });

    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    res.json(assignment);
  } catch (error) {
    console.error('Error fetching assignment:', error);
    res.status(500).json({ error: 'Failed to fetch assignment' });
  }
});

// Create new assignment
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      courseId,
      language,
      dueDate,
      totalPoints,
      rubric,
      testCases,
    } = req.body;

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description,
        courseId,
        language,
        dueDate: new Date(dueDate),
        totalPoints,
        rubric: rubric
          ? {
              create: {
                criteria: {
                  create: rubric.criteria.map((item: any, index: number) => ({
                    category: item.category,
                    description: item.description,
                    maxPoints: item.maxPoints,
                    weight: item.weight || 1.0,
                    order: index,
                  })),
                },
              },
            }
          : undefined,
        testCases: testCases
          ? {
              create: testCases.map((test: any, index: number) => ({
                name: test.name,
                input: test.input,
                expectedOutput: test.expectedOutput,
                points: test.points,
                timeout: test.timeout || 5000,
                order: index,
              })),
            }
          : undefined,
      },
      include: {
        rubric: {
          include: {
            criteria: true,
          },
        },
        testCases: true,
      },
    });

    res.status(201).json(assignment);
  } catch (error) {
    console.error('Error creating assignment:', error);
    res.status(500).json({ error: 'Failed to create assignment' });
  }
});

// Update assignment
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, language, dueDate, totalPoints } = req.body;

    const assignment = await prisma.assignment.update({
      where: { id },
      data: {
        title,
        description,
        language,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        totalPoints,
      },
      include: {
        rubric: {
          include: {
            criteria: true,
          },
        },
        testCases: true,
      },
    });

    res.json(assignment);
  } catch (error) {
    console.error('Error updating assignment:', error);
    res.status(500).json({ error: 'Failed to update assignment' });
  }
});

// Delete assignment
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.assignment.delete({
      where: { id },
    });

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    res.status(500).json({ error: 'Failed to delete assignment' });
  }
});

export default router;
