import { Hono } from 'hono';
import { AppEnv } from '../types';
import {
  generateSalt,
  hashPin,
  normalizeIndianPhone,
  sanitizeShop,
  sellerAuth,
  signSellerToken,
  timingSafeEqual,
} from '../auth';

const SUBSCRIPTION_AMOUNT_INR = 99;

export const sellerRoutes = new Hono<AppEnv>();

function getPaymentConfig(env: AppEnv['Bindings']) {
  return {
    upi_vpa: env.ADMIN_UPI_VPA || 'haatbazaar@upi',
    amount: SUBSCRIPTION_AMOUNT_INR,
  };
}

// -------------------------------------------------------------
// POST /api/sellers/register
// -------------------------------------------------------------
sellerRoutes.post('/register', async (c) => {
  try {
    const db = c.env.DB;
    if (!db) return c.json({ error: 'Database connection unavailable' }, 500);
    if (!c.env.JWT_SECRET) {
      return c.json(
        { error: 'Server configuration error: JWT_SECRET environment variable is not set.' },
        500
      );
    }

    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const name = String(body.name || '').trim();
    const ownerName = String(body.owner_name || '').trim();
    const phone = normalizeIndianPhone(body.phone);
    const pin = String(body.pin || '').trim();
    const category = String(body.category || '').trim();
    const hamletWard = String(body.hamlet_ward || '').trim();
    const landmark = body.landmark ? String(body.landmark).trim() : null;
    const upiId = body.upi_id ? String(body.upi_id).trim() : null;

    if (name.length < 2) {
      return c.json({ error: 'Shop name must be at least 2 characters.' }, 400);
    }
    if (ownerName.length < 2) {
      return c.json({ error: 'Owner name must be at least 2 characters.' }, 400);
    }
    if (!/^\d{10}$/.test(phone)) {
      return c.json({ error: 'Please enter a valid 10-digit mobile number.' }, 400);
    }
    if (!/^\d{4,6}$/.test(pin)) {
      return c.json({ error: 'PIN must be 4 to 6 digits.' }, 400);
    }
    if (!category) {
      return c.json({ error: 'Please select a shop category.' }, 400);
    }
    if (hamletWard.length < 2) {
      return c.json({ error: 'Please enter your village / hamlet / ward.' }, 400);
    }

    const existing = await db
      .prepare('SELECT id FROM shops WHERE phone = ?')
      .bind(phone)
      .first<{ id: string }>();

    if (existing) {
      return c.json(
        { error: 'This mobile number is already registered. Please log in instead.' },
        409
      );
    }

    const shopId = crypto.randomUUID();
    const pinSalt = generateSalt();
    const pinHash = await hashPin(pin, pinSalt);

    await db
      .prepare(
        `INSERT INTO shops (
          id, name, owner_name, phone, pin_hash, pin_salt,
          category, hamlet_ward, landmark, upi_id,
          status, last_active_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'), datetime('now'), datetime('now'))`
      )
      .bind(shopId, name, ownerName, phone, pinHash, pinSalt, category, hamletWard, landmark, upiId)
      .run();

    const shop = await db.prepare('SELECT * FROM shops WHERE id = ?').bind(shopId).first();
    const token = await signSellerToken(shopId, phone, c.env.JWT_SECRET);

    return c.json(
      {
        success: true,
        token,
        shop: sanitizeShop(shop),
        payment_config: getPaymentConfig(c.env),
        message: 'Shop registered! Submit your ₹99 UPI payment to activate listing.',
      },
      201
    );
  } catch (err: any) {
    console.error('Seller register error:', err);
    return c.json({ error: err.message || 'Registration failed' }, 500);
  }
});

// -------------------------------------------------------------
// POST /api/sellers/login
// -------------------------------------------------------------
sellerRoutes.post('/login', async (c) => {
  try {
    const db = c.env.DB;
    if (!db) return c.json({ error: 'Database connection unavailable' }, 500);
    if (!c.env.JWT_SECRET) {
      return c.json(
        { error: 'Server configuration error: JWT_SECRET environment variable is not set.' },
        500
      );
    }

    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const phone = normalizeIndianPhone(body.phone);
    const pin = String(body.pin || '').trim();

    if (!/^\d{10}$/.test(phone) || !/^\d{4,6}$/.test(pin)) {
      return c.json({ error: 'Enter a valid 10-digit mobile number and 4-6 digit PIN.' }, 400);
    }

    const shop = await db
      .prepare('SELECT * FROM shops WHERE phone = ?')
      .bind(phone)
      .first<Record<string, any>>();

    if (!shop) {
      return c.json({ error: 'Invalid mobile number or PIN.' }, 401);
    }

    const candidateHash = await hashPin(pin, String(shop.pin_salt));
    if (!timingSafeEqual(candidateHash, String(shop.pin_hash))) {
      return c.json({ error: 'Invalid mobile number or PIN.' }, 401);
    }

    const token = await signSellerToken(String(shop.id), String(shop.phone), c.env.JWT_SECRET);

    const latestSub = await db
      .prepare('SELECT * FROM subscriptions WHERE shop_id = ? ORDER BY submitted_at DESC LIMIT 1')
      .bind(shop.id)
      .first();

    return c.json({
      success: true,
      token,
      shop: sanitizeShop(shop),
      subscription: latestSub || null,
      payment_config: getPaymentConfig(c.env),
    });
  } catch (err: any) {
    console.error('Seller login error:', err);
    return c.json({ error: err.message || 'Login failed' }, 500);
  }
});

// -------------------------------------------------------------
// Protected Seller Routes (JWT Required)
// -------------------------------------------------------------
sellerRoutes.use('/*', sellerAuth);

// GET /api/sellers/me - Get current seller's shop + latest subscription
sellerRoutes.get('/me', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');

    const shop = await db.prepare('SELECT * FROM shops WHERE id = ?').bind(shopId).first();
    if (!shop) {
      return c.json({ error: 'Shop account not found' }, 404);
    }

    const subscription = await db
      .prepare('SELECT * FROM subscriptions WHERE shop_id = ? ORDER BY submitted_at DESC LIMIT 1')
      .bind(shopId)
      .first();

    return c.json({
      success: true,
      shop: sanitizeShop(shop),
      subscription: subscription || null,
      payment_config: getPaymentConfig(c.env),
    });
  } catch (err: any) {
    console.error('Seller me error:', err);
    return c.json({ error: err.message || 'Failed to load profile' }, 500);
  }
});

// PATCH /api/sellers/me - Update basic shop info (landmark, upi_id, etc.)
sellerRoutes.patch('/me', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const shop = await db
      .prepare('SELECT * FROM shops WHERE id = ?')
      .bind(shopId)
      .first<Record<string, any>>();
    if (!shop) return c.json({ error: 'Shop not found' }, 404);

    const name = body.name !== undefined ? String(body.name).trim() : shop.name;
    const category = body.category !== undefined ? String(body.category).trim() : shop.category;
    const hamletWard =
      body.hamlet_ward !== undefined ? String(body.hamlet_ward).trim() : shop.hamlet_ward;
    const landmark =
      body.landmark !== undefined
        ? body.landmark
          ? String(body.landmark).trim()
          : null
        : shop.landmark;
    const upiId =
      body.upi_id !== undefined ? (body.upi_id ? String(body.upi_id).trim() : null) : shop.upi_id;

    if (name.length < 2 || hamletWard.length < 2 || !category) {
      return c.json({ error: 'Shop name, category, and village/ward are required.' }, 400);
    }

    await db
      .prepare(
        `UPDATE shops
         SET name = ?, category = ?, hamlet_ward = ?, landmark = ?, upi_id = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(name, category, hamletWard, landmark, upiId, shopId)
      .run();

    const updated = await db.prepare('SELECT * FROM shops WHERE id = ?').bind(shopId).first();
    return c.json({ success: true, shop: sanitizeShop(updated) });
  } catch (err: any) {
    console.error('Seller profile update error:', err);
    return c.json({ error: err.message || 'Failed to update shop details' }, 500);
  }
});

// POST /api/sellers/submit-payment - Submit UPI UTR for verification
sellerRoutes.post('/submit-payment', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const utrNumber = String(body.utr_number || '')
      .replace(/\s+/g, '')
      .toUpperCase();
    const amount = body.amount !== undefined ? Number(body.amount) : SUBSCRIPTION_AMOUNT_INR;

    if (!/^[A-Z0-9]{10,22}$/.test(utrNumber)) {
      return c.json(
        { error: 'Please enter a valid 12-digit UPI UTR / Reference number (no spaces).' },
        400
      );
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return c.json({ error: 'Invalid subscription amount.' }, 400);
    }

    const existingUtr = await db
      .prepare('SELECT id FROM subscriptions WHERE utr_number = ?')
      .bind(utrNumber)
      .first();

    if (existingUtr) {
      return c.json(
        { error: 'This UTR number has already been submitted. Please check your transaction reference.' },
        409
      );
    }

    const subId = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO subscriptions (
          id, shop_id, utr_number, amount, submitted_at, status
        ) VALUES (?, ?, ?, ?, datetime('now'), 'under_review')`
      )
      .bind(subId, shopId, utrNumber, amount)
      .run();

    const subscription = await db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .bind(subId)
      .first();

    return c.json(
      {
        success: true,
        subscription,
        message: 'UTR submitted! Your shop will be activated within 24 hours after admin verification.',
      },
      201
    );
  } catch (err: any) {
    console.error('Submit payment error:', err);
    return c.json({ error: err.message || 'Failed to submit payment' }, 500);
  }
});

// PATCH /api/sellers/refresh - Mark shop as active/open today
sellerRoutes.patch('/refresh', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');

    await db
      .prepare(
        `UPDATE shops
         SET last_active_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(shopId)
      .run();

    const updated = await db
      .prepare('SELECT last_active_at FROM shops WHERE id = ?')
      .bind(shopId)
      .first<{ last_active_at: string }>();

    if (!updated) {
      return c.json({ error: 'Shop not found' }, 404);
    }

    return c.json({
      success: true,
      last_active_at: updated.last_active_at,
      message: 'Shop marked as open today!',
    });
  } catch (err: any) {
    console.error('Seller refresh error:', err);
    return c.json({ error: err.message || 'Failed to refresh shop status' }, 500);
  }
});

// GET /api/sellers/items - Get own items list
sellerRoutes.get('/items', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');

    const { results } = await db
      .prepare(
        `SELECT id, shop_id, name, price, unit, is_in_stock, sort_order, last_stock_update, created_at, updated_at
         FROM items
         WHERE shop_id = ?
         ORDER BY is_in_stock DESC, sort_order ASC, created_at DESC`
      )
      .bind(shopId)
      .all();

    return c.json({
      success: true,
      items: results || [],
    });
  } catch (err: any) {
    console.error('Seller list items error:', err);
    return c.json({ error: err.message || 'Failed to load items' }, 500);
  }
});

// POST /api/sellers/items - Add new item
sellerRoutes.post('/items', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const name = String(body.name || '').trim();
    if (name.length < 1) {
      return c.json({ error: 'Item name is required.' }, 400);
    }

    let price: number | null = null;
    if (body.price !== undefined && body.price !== null && String(body.price).trim() !== '') {
      const parsed = Number(body.price);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return c.json({ error: 'Price must be a valid positive number.' }, 400);
      }
      price = parsed;
    }

    const unit = body.unit ? String(body.unit).trim() : null;
    const isInStock = body.is_in_stock === 0 || body.is_in_stock === false ? 0 : 1;
    const itemId = crypto.randomUUID();

    await db
      .prepare(
        `INSERT INTO items (
          id, shop_id, name, price, unit, is_in_stock, sort_order, last_stock_update, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'), datetime('now'), datetime('now'))`
      )
      .bind(itemId, shopId, name, price, unit, isInStock)
      .run();

    const item = await db.prepare('SELECT * FROM items WHERE id = ?').bind(itemId).first();

    return c.json(
      {
        success: true,
        item,
        message: 'Item added to catalog.',
      },
      201
    );
  } catch (err: any) {
    console.error('Seller add item error:', err);
    return c.json({ error: err.message || 'Failed to add item' }, 500);
  }
});

// PATCH /api/sellers/items/:itemId - Edit item details
sellerRoutes.patch('/items/:itemId', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const itemId = c.req.param('itemId');
    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return c.json({ error: 'Invalid request body' }, 400);
    }

    const existing = await db
      .prepare('SELECT * FROM items WHERE id = ? AND shop_id = ?')
      .bind(itemId, shopId)
      .first<Record<string, any>>();

    if (!existing) {
      return c.json({ error: 'Item not found' }, 404);
    }

    const name = body.name !== undefined ? String(body.name).trim() : existing.name;
    if (!name) {
      return c.json({ error: 'Item name cannot be empty.' }, 400);
    }

    let price: number | null = existing.price;
    if (body.price !== undefined) {
      if (body.price === null || String(body.price).trim() === '') {
        price = null;
      } else {
        const parsed = Number(body.price);
        if (!Number.isFinite(parsed) || parsed < 0) {
          return c.json({ error: 'Price must be a valid positive number.' }, 400);
        }
        price = parsed;
      }
    }

    const unit =
      body.unit !== undefined ? (body.unit ? String(body.unit).trim() : null) : existing.unit;
    const nextStock =
      body.is_in_stock !== undefined
        ? body.is_in_stock === 0 || body.is_in_stock === false
          ? 0
          : 1
        : existing.is_in_stock;

    const stockChanged = nextStock !== existing.is_in_stock;

    await db
      .prepare(
        `UPDATE items
         SET name = ?, price = ?, unit = ?, is_in_stock = ?,
             last_stock_update = CASE WHEN ? THEN datetime('now') ELSE last_stock_update END,
             updated_at = datetime('now')
         WHERE id = ? AND shop_id = ?`
      )
      .bind(name, price, unit, nextStock, stockChanged ? 1 : 0, itemId, shopId)
      .run();

    const updated = await db.prepare('SELECT * FROM items WHERE id = ?').bind(itemId).first();

    return c.json({
      success: true,
      item: updated,
    });
  } catch (err: any) {
    console.error('Seller update item error:', err);
    return c.json({ error: err.message || 'Failed to update item' }, 500);
  }
});

// PATCH /api/sellers/items/:itemId/stock - Quick toggle stock status
sellerRoutes.patch('/items/:itemId/stock', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const itemId = c.req.param('itemId');
    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== 'object' || body.is_in_stock === undefined) {
      return c.json({ error: 'is_in_stock value is required' }, 400);
    }

    const nextStock = body.is_in_stock === 1 || body.is_in_stock === true ? 1 : 0;

    const result = await db
      .prepare(
        `UPDATE items
         SET is_in_stock = ?, last_stock_update = datetime('now'), updated_at = datetime('now')
         WHERE id = ? AND shop_id = ?`
      )
      .bind(nextStock, itemId, shopId)
      .run();

    if (!result.meta || result.meta.changes === 0) {
      return c.json({ error: 'Item not found' }, 404);
    }

    const updated = await db.prepare('SELECT * FROM items WHERE id = ?').bind(itemId).first();
    return c.json({
      success: true,
      item: updated,
    });
  } catch (err: any) {
    console.error('Seller stock toggle error:', err);
    return c.json({ error: err.message || 'Failed to update stock status' }, 500);
  }
});

// DELETE /api/sellers/items/:itemId - Delete item
sellerRoutes.delete('/items/:itemId', async (c) => {
  try {
    const db = c.env.DB;
    const { sub: shopId } = c.get('seller');
    const itemId = c.req.param('itemId');

    const result = await db
      .prepare('DELETE FROM items WHERE id = ? AND shop_id = ?')
      .bind(itemId, shopId)
      .run();

    if (!result.meta || result.meta.changes === 0) {
      return c.json({ error: 'Item not found' }, 404);
    }

    return c.json({
      success: true,
      message: 'Item deleted from catalog.',
    });
  } catch (err: any) {
    console.error('Seller delete item error:', err);
    return c.json({ error: err.message || 'Failed to delete item' }, 500);
  }
});
