// File: src/modules/admin/lotteryRoom.routes.ts
import express from 'express';
import { authenticateAdmin } from '../../middlewares/admin';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET all rooms
router.get('/rooms', authenticateAdmin, async (req, res) => {
  try {
    const rooms = await prisma.lotteryRoom.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// GET room by ID
router.get('/rooms/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const room = await prisma.lotteryRoom.findUnique({ where: { id } });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// CREATE room
router.post('/rooms', authenticateAdmin, async (req, res) => {
  try {
    const room = await prisma.lotteryRoom.create({ data: req.body });
    res.status(201).json(room);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// UPDATE room
router.put('/rooms/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const room = await prisma.lotteryRoom.update({ where: { id }, data: req.body });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update room' });
  }
});

// DELETE room
router.delete('/rooms/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.lotteryRoom.delete({ where: { id } });
    res.json({ message: 'Room deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete room' });
  }
});

export default router;
