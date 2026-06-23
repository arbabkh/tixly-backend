import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export type AuditAction = 
  | 'USER_BAN'
  | 'USER_UNBAN'
  | 'USER_DELETE'
  | 'USER_CREATE'
  | 'USER_UPDATE_BALANCE'
  | 'BULK_USER_BAN'
  | 'BULK_USER_DELETE'
  | 'GIFT_CARD_ASSIGN'
  | 'GIFT_CARD_CREATE'
  | 'GIFT_CARD_DELETE'
  | 'PACKAGE_CREATE'
  | 'PACKAGE_UPDATE'
  | 'PACKAGE_DELETE'
  | 'WITHDRAWAL_APPROVE'
  | 'WITHDRAWAL_REJECT'
  | 'WITHDRAWAL_PAID'
  | 'LOTTERY_COMPLETE'
  | 'LOTTERY_CANCEL'
  | 'SETTING_UPDATE'
  | 'NOTIFICATION_SEND'
  | 'NOTIFICATION_BROADCAST'
  | 'BADGE_TOGGLE'
  | 'MISSION_TOGGLE';

export type AuditEntity = 
  | 'User'
  | 'GiftCard'
  | 'Package'
  | 'Withdrawal'
  | 'Lottery'
  | 'Setting'
  | 'Notification'
  | 'Badge'
  | 'Mission';

interface AuditLogData {
  adminEmail: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}

class AuditLogService {
  /**
   * Create an audit log entry
   */
  async log(data: AuditLogData) {
    try {
      const auditLog = await prisma.auditLog.create({
        data: {
          adminEmail: data.adminEmail,
          action: data.action,
          entity: data.entity,
          entityId: data.entityId,
          details: data.details || {},
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        }
      });
      
      console.log(`📊 Audit Log: ${data.action} on ${data.entity} by ${data.adminEmail}`);
      return auditLog;
    } catch (error) {
      console.error('Failed to create audit log:', error);
      // Don't throw - audit logging failure shouldn't break the main operation
      return null;
    }
  }

  /**
   * Get audit logs with filters
   */
  async getLogs(filters: {
    adminEmail?: string;
    action?: string;
    entity?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }) {
    const { adminEmail, action, entity, startDate, endDate, page = 1, limit = 50 } = filters;
    
    const where: any = {};
    
    if (adminEmail) where.adminEmail = adminEmail;
    if (action) where.action = action;
    if (entity) where.entity = entity;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }
    
    const skip = (page - 1) * limit;
    
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where })
    ]);
    
    return {
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get audit log statistics
   */
  async getStats(filters: {
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = {};
    
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = filters.startDate;
      if (filters.endDate) where.createdAt.lte = filters.endDate;
    }
    
    const [totalActions, actionCounts, entityCounts, adminCounts] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.groupBy({
        by: ['action'],
        where,
        _count: true,
      }),
      prisma.auditLog.groupBy({
        by: ['entity'],
        where,
        _count: true,
      }),
      prisma.auditLog.groupBy({
        by: ['adminEmail'],
        where,
        _count: true,
      })
    ]);
    
    return {
      totalActions,
      byAction: actionCounts.map(a => ({ action: a.action, count: a._count })),
      byEntity: entityCounts.map(e => ({ entity: e.entity, count: e._count })),
      byAdmin: adminCounts.map(a => ({ adminEmail: a.adminEmail, count: a._count }))
    };
  }
}

export default new AuditLogService();
