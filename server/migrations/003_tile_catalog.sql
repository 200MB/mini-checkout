ALTER TABLE products ADD COLUMN image TEXT NOT NULL DEFAULT '';

UPDATE products p SET name = v.name, price_cents = v.price, stock = v.stock, image = v.image
  FROM (VALUES
    ('Running Sneakers',      'Zurich Vision 60×60',    23799, 12, 'vision'),
    ('Leather Backpack',      'Zurich Pearl 60×60',     31249, 5,  'pearl'),
    ('Wireless Headphones',   'Zurich Grey 60×60',      31249, 8,  'grey'),
    ('Cotton T-Shirt',        'Zurich Dark Grey 60×60', 31249, 40, 'dark-grey'),
    ('Steel Water Bottle',    'Windsor White Oak',      31249, 25, 'oak'),
    ('Limited Edition Watch', 'Sicily Grey Décor 30×60', 31249, 1, 'decor')
  ) AS v(old_name, name, price, stock, image)
 WHERE p.name = v.old_name;

INSERT INTO products (name, price_cents, stock, image) VALUES
  ('Sardinia White', 31249, 15, 'sardinia'),
  ('Sicily Grey 30×60', 31249, 20, 'sicily');
