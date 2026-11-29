const { z } = require('zod');

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['HQ_ADMIN', 'OUTLET_MANAGER', 'CASHIER']),
    outletId: z.number().int().positive().nullable().optional()
  })
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1, 'Password is required')
  })
});

const createOutletSchema = z.object({
  body: z.object({
    code: z.string().min(2).max(20),
    name: z.string().min(2).max(150),
    address: z.string().optional()
  })
});

const updateOutletSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'Outlet ID must be a numeric string')
  }),
  body: z.object({
    name: z.string().min(2).max(150).optional(),
    address: z.string().optional(),
    isActive: z.boolean().optional()
  })
});

const createMasterMenuItemSchema = z.object({
  body: z.object({
    sku: z.string().min(2).max(50),
    name: z.string().min(2).max(150),
    description: z.string().optional(),
    category: z.string().min(2).max(50),
    basePrice: z.number().nonnegative('Base price must be >= 0')
  })
});

const assignMenuItemSchema = z.object({
  params: z.object({
    outletId: z.string().regex(/^\d+$/, 'Outlet ID must be a numeric string')
  }),
  body: z.object({
    menuItemId: z.number().int().positive(),
    overridePrice: z.number().nonnegative().nullable().optional(),
    isAvailable: z.boolean().optional()
  })
});

const updateStockSchema = z.object({
  params: z.object({
    outletId: z.string().regex(/^\d+$/, 'Outlet ID must be a numeric string')
  }),
  body: z.object({
    menuItemId: z.number().int().positive(),
    currentStock: z.number().int().nonnegative('Current stock must be >= 0'),
    safetyStock: z.number().int().nonnegative().optional()
  })
});

const createOrderSchema = z.object({
  body: z.object({
    outletId: z.number().int().positive(),
    items: z.array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().positive('Quantity must be at least 1')
      })
    ).min(1, 'Order must contain at least one item'),
    taxRate: z.number().min(0).max(1).optional()
  })
});

const reportQuerySchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional()
  })
});

module.exports = {
  registerSchema,
  loginSchema,
  createOutletSchema,
  updateOutletSchema,
  createMasterMenuItemSchema,
  assignMenuItemSchema,
  updateStockSchema,
  createOrderSchema,
  reportQuerySchema
};
