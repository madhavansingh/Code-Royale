import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/db';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    const user = await prisma.user.create({
      data: {
        username,
        email,
        password_hash: password // In prod, hash with bcrypt
      }
    });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'super_secret_jwt_key_coderoyale_mvp');
    res.json({ token, user: { id: user.id, username: user.username, rating: user.rating }});
  } catch (err: any) {
    res.status(400).json({ error: 'Registration failed', details: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || user.password_hash !== password) {
       res.status(401).json({ error: 'Invalid credentials' });
       return;
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'super_secret_jwt_key_coderoyale_mvp');
    res.json({ token, user: { id: user.id, username: user.username, rating: user.rating }});
  } catch (err: any) {
    res.status(500).json({ error: 'Login failed' });
  }
});

export default router;
