const db = require('../config/db');

// 1. Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM products');
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 2. Get single product by ID
exports.getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 3. Create a new product (Validation & 409 Conflict check)
exports.createProduct = async (req, res) => {
  const { name, price, stock, category_id, sku } = req.body;

  // Validation: Check for required fields (400)
  if (!name || price === undefined || stock === undefined || !category_id || !sku) {
    return res.status(400).json({ error: 'Invalid input. All fields are required.' });
  }

  // Validation: Check for negative values (400)
  if (price < 0 || stock < 0) {
    return res.status(400).json({ error: 'Price and stock cannot be negative.' });
  }

  try {
    // Check for duplicate SKU (409 Conflict)
    const skuCheck = await db.query('SELECT sku FROM products WHERE sku = $1', [sku]);
    if (skuCheck.rows.length > 0) {
      return res.status(409).json({ error: 'Duplicate data: SKU already exists.' });
    }

    // Insert product using Parameterized Query
    const query = `
      INSERT INTO products (name, price, stock, category_id, sku)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `;
    const values = [name, price, stock, category_id, sku];
    const result = await db.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 4. Update a product
exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, price, stock, category_id, sku } = req.body;

  try {
    const query = `
      UPDATE products 
      SET name = $1, price = $2, stock = $3, category_id = $4, sku = $5
      WHERE id = $6 RETURNING *
    `;
    const values = [name, price, stock, category_id, sku, id];
    const result = await db.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 5. Deactivate a product (PATCH)
exports.deactivateProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      'UPDATE products SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.status(200).json({ message: 'Product deactivated successfully', product: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 6. Delete a product
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};