import { Router, Request, Response } from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import prisma from '../lib/prisma';
import path from 'path';
import fs from 'fs';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.zip', '.java', '.py', '.js', '.cpp', '.c', '.ts'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only code files and zip archives are allowed.'));
    }
  },
});

// Get all submissions
router.get('/', async (req: Request, res: Response) => {
  try {
    const submissions = await prisma.submission.findMany({
      include: {
        student: true,
        assignment: true,
        files: true,
        grade: true,
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Get submissions by assignment
router.get('/assignment/:assignmentId', async (req: Request, res: Response) => {
  try {
    const { assignmentId } = req.params;

    const submissions = await prisma.submission.findMany({
      where: { assignmentId },
      include: {
        student: true,
        files: true,
        grade: {
          include: {
            testResults: true,
            rubricScores: true,
          },
        },
      },
      orderBy: {
        student: {
          name: 'asc',
        },
      },
    });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Get single submission
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        student: true,
        assignment: {
          include: {
            rubric: {
              include: {
                criteria: true,
              },
            },
            testCases: true,
          },
        },
        files: true,
        grade: {
          include: {
            testResults: true,
            rubricScores: true,
          },
        },
      },
    });

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    res.json(submission);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

// Upload submission (single or multiple files)
router.post('/upload', upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    const { studentId, assignmentId } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const submissionFiles: Array<{ filename: string; content: string; language: string }> = [];

    // Process each uploaded file
    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase();

      if (ext === '.zip') {
        // Extract zip file
        const zip = new AdmZip(file.path);
        const zipEntries = zip.getEntries();

        for (const entry of zipEntries) {
          if (!entry.isDirectory) {
            const entryExt = path.extname(entry.entryName).toLowerCase();
            const codeExtensions = ['.java', '.py', '.js', '.cpp', '.c', '.ts', '.h', '.hpp'];

            if (codeExtensions.includes(entryExt)) {
              try {
                // Extract file content and convert to UTF-8
                const content = entry.getData().toString('utf8');

                // Skip files with null bytes (binary files)
                if (content.includes('\0')) {
                  console.warn(`Skipping file ${entry.entryName}: contains binary data`);
                  continue;
                }

                submissionFiles.push({
                  filename: entry.entryName,
                  content,
                  language: getLanguageFromExtension(entryExt),
                });
              } catch (error) {
                console.error(`Error reading file ${entry.entryName}:`, error);
                // Skip files that can't be read as text
                continue;
              }
            }
          }
        }

        // Delete zip file after extraction
        fs.unlinkSync(file.path);
      } else {
        // Single code file
        const content = fs.readFileSync(file.path, 'utf8');
        submissionFiles.push({
          filename: file.originalname,
          content,
          language: getLanguageFromExtension(ext),
        });

        // Delete uploaded file after reading
        fs.unlinkSync(file.path);
      }
    }

    // Create submission in database
    const submission = await prisma.submission.create({
      data: {
        studentId,
        assignmentId,
        status: 'pending',
        files: {
          create: submissionFiles,
        },
      },
      include: {
        student: true,
        assignment: true,
        files: true,
      },
    });

    res.status(201).json(submission);
  } catch (error) {
    console.error('Error uploading submission:', error);
    res.status(500).json({ error: 'Failed to upload submission' });
  }
});

// Delete submission
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.submission.delete({
      where: { id },
    });

    res.json({ message: 'Submission deleted successfully' });
  } catch (error) {
    console.error('Error deleting submission:', error);
    res.status(500).json({ error: 'Failed to delete submission' });
  }
});

// Helper function to determine language from file extension
function getLanguageFromExtension(ext: string): string {
  const languageMap: Record<string, string> = {
    '.py': 'python',
    '.java': 'java',
    '.js': 'javascript',
    '.ts': 'typescript',
    '.cpp': 'cpp',
    '.c': 'c',
    '.h': 'c',
    '.hpp': 'cpp',
  };

  return languageMap[ext.toLowerCase()] || 'plaintext';
}

export default router;
