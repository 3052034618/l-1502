import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest, logOperation } from '../middleware/auth.js';
import { RoomService } from '../services/index.js';
import { DormitoryRepository, RoomRepository, BedRepository } from '../repositories/RoomRepository.js';

const router = Router();
const roomService = new RoomService();
const dormRepo = new DormitoryRepository();
const roomRepo = new RoomRepository();
const bedRepo = new BedRepository();

router.get('/dormitories', authMiddleware, (_req: Request, res: Response) => {
  const dormitories = roomService.getDormitories();
  res.json({ success: true, data: dormitories });
});

router.get('/dormitories/stats', authMiddleware, (_req: Request, res: Response) => {
  const stats = roomService.getDormitoryStats();
  res.json({ success: true, data: stats });
});

router.post('/dormitories', authMiddleware, logOperation('dormitory', '新增宿舍楼'), (req: AuthRequest, res: Response) => {
  const dorm = dormRepo.create(req.body);
  res.json({ success: true, data: dorm });
});

router.put('/dormitories/:id', authMiddleware, logOperation('dormitory', '更新宿舍楼'), (req: AuthRequest, res: Response) => {
  const dorm = dormRepo.update(req.params.id, req.body);
  res.json({ success: true, data: dorm });
});

router.delete('/dormitories/:id', authMiddleware, logOperation('dormitory', '删除宿舍楼'), (req: AuthRequest, res: Response) => {
  dormRepo.delete(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

router.get('/rooms', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 20, dormitoryId, floor, roomType, status, keyword } = req.query;
  const result = roomRepo.findAll({
    page: Number(page),
    pageSize: Number(pageSize),
    dormitoryId: dormitoryId as string,
    floor: floor ? Number(floor) : undefined,
    roomType: roomType as string,
    status: status as string,
    keyword: keyword as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/rooms/:id', authMiddleware, (req: Request, res: Response) => {
  const room = roomRepo.findById(req.params.id);
  if (!room) {
    res.status(404).json({ success: false, message: '房间不存在' });
    return;
  }
  res.json({ success: true, data: room });
});

router.get('/rooms/:id/beds', authMiddleware, (req: Request, res: Response) => {
  const result = bedRepo.findAll({ roomId: req.params.id, pageSize: 100 });
  res.json({ success: true, data: result.list });
});

router.post('/rooms', authMiddleware, logOperation('room', '新增房间'), (req: AuthRequest, res: Response) => {
  const room = roomRepo.create(req.body);
  if (room) {
    const bedCount = room.bed_count;
    for (let i = 1; i <= bedCount; i++) {
      bedRepo.create({
        roomId: room.id,
        bedNumber: String(i),
        status: 'empty',
      });
    }
  }
  res.json({ success: true, data: room });
});

router.put('/rooms/:id', authMiddleware, logOperation('room', '更新房间'), (req: AuthRequest, res: Response) => {
  const room = roomRepo.update(req.params.id, req.body);
  res.json({ success: true, data: room });
});

router.delete('/rooms/:id', authMiddleware, logOperation('room', '删除房间'), (req: AuthRequest, res: Response) => {
  roomRepo.delete(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

router.get('/beds/available', authMiddleware, (req: Request, res: Response) => {
  const { gender, department, preferredRoomType, dormitoryId } = req.query;
  const beds = bedRepo.findAvailableBeds({
    gender: gender as string,
    department: department as string,
    preferredRoomType: preferredRoomType as string,
    dormitoryId: dormitoryId as string,
  });
  res.json({ success: true, data: beds });
});

router.post('/rooms/import', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);
    const result = await roomService.importRooms(buffer);
    res.json({ success: result.success, data: result });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || '导入失败' });
  }
});

router.get('/rooms/floors/:dormitoryId', authMiddleware, (req: Request, res: Response) => {
  const floors = roomRepo.getFloorsByDormitory(req.params.dormitoryId);
  res.json({ success: true, data: floors });
});

export default router;
