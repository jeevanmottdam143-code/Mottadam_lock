import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { requireAuth, requireAdmin, requireSuperAdmin } from '../middleware/auth.js';
import { uploadLimiter, authEventLimiter, publicShareLimiter, healthLimiter } from '../middleware/limits.js';
import * as me from '../controllers/me.controller.js';
import * as docs from '../controllers/documents.controller.js';
import * as tax from '../controllers/taxonomy.controller.js';
import * as dash from '../controllers/dashboard.controller.js';
import * as notif from '../controllers/notifications.controller.js';
import * as fam from '../controllers/family.controller.js';
import * as shares from '../controllers/shares.controller.js';
import * as reports from '../controllers/reports.controller.js';
import * as admin from '../controllers/admin.controller.js';
import { publicHealth } from '../controllers/health.controller.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.maxFileBytes, files: 1 } });
const r = Router();

// ---- public ----
r.get('/health', healthLimiter, publicHealth);
r.post('/auth/failed-login', authEventLimiter, me.failedLogin);
r.get('/public/share/:token', publicShareLimiter, shares.publicMeta);
r.post('/public/share/:token/access', publicShareLimiter, shares.publicAccess);
r.post('/public/share/:token/report', publicShareLimiter, shares.publicReport);

// ---- everything below needs a signed-in, non-suspended user ----
r.use(requireAuth);

r.get('/me', me.getMe);
r.patch('/me', me.updateMe);
r.post('/me/avatar', uploadLimiter, upload.single('file'), me.uploadAvatar);
r.patch('/settings', me.updateSettings);
r.post('/auth/event', authEventLimiter, me.authEvent);

r.get('/dashboard', dash.dashboard);
r.get('/storage', dash.storage);

r.get('/documents', docs.list);
r.post('/documents', uploadLimiter, upload.single('file'), docs.upload);
r.get('/documents/:id', docs.get);
r.patch('/documents/:id', docs.update);
r.post('/documents/:id/favourite', docs.setFavourite);
r.post('/documents/:id/trash', docs.trash);
r.post('/documents/:id/restore', docs.restore);
r.delete('/documents/:id', docs.destroy);
r.get('/documents/:id/url', docs.fileUrl);

r.get('/categories', tax.listCategories);
r.post('/categories', tax.createCategory);
r.delete('/categories/:id', tax.deleteCategory);
r.get('/folders', tax.listFolders);
r.post('/folders', tax.createFolder);
r.patch('/folders/:id', tax.updateFolder);
r.delete('/folders/:id', tax.deleteFolder);

r.get('/notifications', notif.list);
r.post('/notifications/read-all', notif.markAllRead);
r.delete('/notifications', notif.removeAll);
r.post('/notifications/:id/read', notif.markRead);
r.delete('/notifications/:id', notif.remove);

r.get('/family', fam.overview);
r.post('/family/groups', fam.createGroup);
r.delete('/family/groups/:id', fam.deleteGroup);
r.post('/family/groups/:id/invite', fam.invite);
r.post('/family/groups/:groupId/upload', uploadLimiter, upload.single('file'), fam.familyUpload);
r.post('/family/invitations/:id/accept', fam.respondInvite(true));
r.post('/family/invitations/:id/decline', fam.respondInvite(false));
r.patch('/family/members/:id', fam.updateMember);
r.delete('/family/members/:id', fam.removeMember);
r.post('/family/share', fam.share);
r.delete('/family/share/:id', fam.revokeShare);
r.get('/family/shared-with-me', fam.sharedWithMe);
r.get('/family/shared/:id/url', fam.sharedUrl);

r.get('/shares', shares.list);
r.post('/shares', shares.create);
r.delete('/shares/:id', shares.revoke);
r.get('/shares/:id/events', shares.events);

r.post('/reports', reports.create);

// ---- administrators (role-based; metadata and aggregates only, never document contents) ----
const a = Router();
a.use(requireAdmin);
a.get('/overview', admin.overview);
a.get('/users', admin.users);
a.get('/users/:id', admin.userDetail);
a.post('/users/:id/suspend', admin.suspend);
a.post('/users/:id/reactivate', admin.reactivate);
a.patch('/users/:id/role', requireSuperAdmin, admin.setRole);
a.get('/security', admin.security);
a.get('/storage', admin.storage);
a.get('/health', admin.health);
a.get('/reports', admin.reports);
a.patch('/reports/:id', admin.updateReport);
r.use('/admin', a);

export default r;
