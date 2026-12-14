const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const Database = require('better-sqlite3');

const root = path.join(__dirname, '..');
const csvPath = path.join(root, 'database', 'compound_bows.csv');

function splitCsvLine(line) {
  const values = [];
  let current = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ';' && !quoted) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

function optionalNumber(value) {
  if (!value) return null;
  const number = Number(value.replace(',', '.'));
  if (!Number.isFinite(number)) {
    throw new Error(`Valor numérico inválido: "${value}"`);
  }
  return number;
}

function optionalInteger(value) {
  if (!value) return null;
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) {
    throw new Error(`Valor entero inválido: "${value}"`);
  }
  return number;
}

function importCompoundBows(db, sourcePath = csvPath) {
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`No existe el archivo CSV: ${sourcePath}`);
  }

  const lines = fs.readFileSync(sourcePath, 'utf8')
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('#'));

  if (lines.length === 0) {
    console.log('El catálogo CSV está vacío; no se importó ningún arco.');
    return { brands: 0, models: 0 };
  }

  const brandsSeen = new Set();
  let modelCount = 0;

  const insertBrand = db.prepare(`
    INSERT INTO compound_bow_brand (name, active)
    VALUES (?, 1)
    ON CONFLICT(name) DO UPDATE SET active = 1
  `);

  const getBrand = db.prepare('SELECT id FROM compound_bow_brand WHERE name = ?');

  const upsertModel = db.prepare(`
    INSERT INTO compound_bow_model (
      brand_id, model_name, model_year, ibo_fps,
      draw_weight_min_lbs, draw_weight_max_lbs,
      draw_length_min_in, draw_length_max_in,
      axle_to_axle_in, brace_height_in, notes, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(brand_id, model_name, model_year) DO UPDATE SET
      ibo_fps = excluded.ibo_fps,
      draw_weight_min_lbs = excluded.draw_weight_min_lbs,
      draw_weight_max_lbs = excluded.draw_weight_max_lbs,
      draw_length_min_in = excluded.draw_length_min_in,
      draw_length_max_in = excluded.draw_length_max_in,
      axle_to_axle_in = excluded.axle_to_axle_in,
      brace_height_in = excluded.brace_height_in,
      notes = excluded.notes,
      active = 1
  `);

  const transaction = db.transaction(() => {
    for (let index = 0; index < lines.length; index += 1) {
      const lineNumber = index + 1;
      const fields = splitCsvLine(lines[index]);

      if (fields.length !== 11) {
        throw new Error(`Línea ${lineNumber}: se esperaban 11 campos y llegaron ${fields.length}.`);
      }

      const [
        brandName,
        modelName,
        modelYearText,
        iboFpsText,
        drawWeightMinText,
        drawWeightMaxText,
        drawLengthMinText,
        drawLengthMaxText,
        axleToAxleText,
        braceHeightText,
        notes,
      ] = fields;

      if (!brandName || !modelName) {
        throw new Error(`Línea ${lineNumber}: marca y modelo son obligatorios.`);
      }

      const modelYear = optionalInteger(modelYearText);
      const iboFps = optionalInteger(iboFpsText);
      if (iboFps === null || iboFps < 1) {
        throw new Error(`Línea ${lineNumber}: ibo_fps debe ser un entero mayor que cero.`);
      }

      insertBrand.run(brandName);
      const brand = getBrand.get(brandName);
      brandsSeen.add(brandName);

      upsertModel.run(
        brand.id,
        modelName,
        modelYear,
        iboFps,
        optionalNumber(drawWeightMinText),
        optionalNumber(drawWeightMaxText),
        optionalNumber(drawLengthMinText),
        optionalNumber(drawLengthMaxText),
        optionalNumber(axleToAxleText),
        optionalNumber(braceHeightText),
        notes || null,
      );
      modelCount += 1;
    }
  });

  transaction();
  return { brands: brandsSeen.size, models: modelCount };
}

function main() {
  const rebuild = !process.argv.includes('--asset-only');

  if (rebuild) {
    const result = spawnSync(process.execPath, [path.join(__dirname, 'build-sqlite-db.js')], {
      cwd: root,
      stdio: 'inherit',
      shell: false,
    });

    if (result.status !== 0) process.exit(result.status || 1);
    return;
  }

  const dbPath = path.join(root, 'assets', 'database', 'myarrows.db');
  if (!fs.existsSync(dbPath)) {
    throw new Error(`No existe ${dbPath}. Ejecuta primero la importación normal.`);
  }

  const db = new Database(dbPath);
  try {
    const result = importCompoundBows(db);
    console.log(`Catálogo actualizado: ${result.brands} marca(s), ${result.models} modelo(s).`);
  } finally {
    db.close();
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`Error al importar arcos compuestos: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { importCompoundBows, csvPath };
