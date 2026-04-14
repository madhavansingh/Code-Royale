import { Router } from 'express';

const router = Router();

// Mock Problem Database for the MVP
const MOCK_PROBLEMS = [
  {
    id: 'a1b2c3d4-0000-0000-0000-000000000000',
    title: 'Two Sum',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    difficulty: 'EASY',
    test_cases: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]' },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]' }
    ]
  }
];

router.get('/', (req, res) => {
  res.json({ problems: MOCK_PROBLEMS });
});

router.get('/:id', (req, res) => {
  const problem = MOCK_PROBLEMS.find((p) => p.id === req.params.id);
  if (!problem) return res.status(404).json({ error: 'Problem not found' });
  res.json(problem);
});

export default router;
