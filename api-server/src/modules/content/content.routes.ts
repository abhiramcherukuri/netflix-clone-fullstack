import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/index.ts';
import { contentController } from './content.controller.ts';

const router = Router();

router.use(authenticate);

router.get('/', contentController.list);
// These must come before /:id, or "trending" is read as an id
router.get('/trending', contentController.trending);
router.get('/new-releases', contentController.newReleases);
router.get('/genre/:genre', contentController.byGenre);
router.get('/:id', contentController.getById);

router.post('/', requireRole('admin'), contentController.create);
router.put('/:id', requireRole('admin'), contentController.update);
router.delete('/:id', requireRole('admin'), contentController.remove);

export const contentRouter = router;
