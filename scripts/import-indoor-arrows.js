const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, '..', 'database', 'indoor_arrows.csv');

function splitFields(line) {
  const fields = [];
  let current = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      quoted = !quoted;
    } else if (char === ';' && !quoted) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function numberOrNull(value) {
  if (!value) return null;
  const number = Number(value.replace(',', '.'));
  if (!Number.isFinite(number)) throw new Error(`Valor numérico inválido: ${value}`);
  return number;
}

function importIndoorArrows(db) {
  if (!fs.existsSync(csvPath)) throw new Error(`No existe ${csvPath}`);

  const lines = fs.readFileSync(csvPath, 'utf8')
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('#'));

  const ensureManufacturer = db.prepare(`
    INSERT INTO manufacturer (name, active)
    VALUES (?, 1)
    ON CONFLICT(name) DO UPDATE SET active = 1
  `);
  const getManufacturer = db.prepare('SELECT id FROM manufacturer WHERE name = ?');
  const upsertModel = db.prepare(`
    INSERT INTO arrow_model (
      manufacturer_id, model_name, arrow_family, material,
      inside_diameter_mm, outside_diameter_mm, description, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(manufacturer_id, model_name) DO UPDATE SET
      arrow_family = excluded.arrow_family,
      material = excluded.material,
      inside_diameter_mm = excluded.inside_diameter_mm,
      outside_diameter_mm = excluded.outside_diameter_mm,
      description = excluded.description,
      active = 1
  `);
  const getModel = db.prepare(`
    SELECT id FROM arrow_model
    WHERE manufacturer_id = ? AND model_name = ?
  `);
  const upsertSpine = db.prepare(`
    INSERT INTO arrow_model_spine (
      arrow_model_id, spine, spine_label, gpi, max_length_inches, notes
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(arrow_model_id, spine) DO UPDATE SET
      spine_label = excluded.spine_label,
      gpi = excluded.gpi,
      max_length_inches = excluded.max_length_inches,
      notes = excluded.notes
  `);

  let models = 0;
  let variants = 0;

  const transaction = db.transaction(() => {
    for (let i = 0; i < lines.length; i += 1) {
      const fields = splitFields(lines[i]);
      if (fields.length !== 10) {
        throw new Error(`Línea ${i + 1}: se esperaban 10 campos y llegaron ${fields.length}.`);
      }

      const [manufacturer, modelName, material, category, inside, outside, labels, gpi, maxLength, description] = fields;
      if (!manufacturer || !modelName || !material || !category) {
        throw new Error(`Línea ${i + 1}: marca, modelo, material y categoría son obligatorios.`);
      }
      if (!['indoor-carbon-23', 'indoor-aluminum-23'].includes(category)) {
        throw new Error(`Línea ${i + 1}: categoría no válida: ${category}`);
      }

      ensureManufacturer.run(manufacturer);
      const brand = getManufacturer.get(manufacturer);
      upsertModel.run(
        brand.id,
        modelName,
        category,
        material,
        numberOrNull(inside),
        numberOrNull(outside),
        description || null,
      );
      const model = getModel.get(brand.id, modelName);
      models += 1;

      const labelList = labels ? labels.split(',').map((value) => value.trim()).filter(Boolean) : [];
      const gpiValue = numberOrNull(gpi);
      const maxLengthValue = numberOrNull(maxLength);

      if (labelList.length === 0) {
        upsertSpine.run(model.id, 0, null, gpiValue, maxLengthValue, description || null);
        variants += 1;
      } else {
        for (const label of labelList) {
          const numericMatch = /^\d+$/.exec(label);
          let spine = numericMatch ? Number.parseInt(label, 10) : 0;
          if (label.startsWith('23') || label.startsWith('22') || label === '22' || label === '23') {
            spine = label.startsWith('2318') ? 300 : label.startsWith('2315') ? 350 : 400;
          }
          upsertSpine.run(model.id, spine, label, gpiValue, maxLengthValue, description || null);
          variants += 1;
        }
      }
    }
  });

  transaction();
  return { models, variants };
}

module.exports = { importIndoorArrows, csvPath };
