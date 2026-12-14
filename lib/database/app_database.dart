import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:path/path.dart';
import 'package:path_provider/path_provider.dart';
import 'package:sqflite/sqflite.dart';

/// Abre la base SQLite embebida, sincronizando el asset con la copia local.
class AppDatabase {
  AppDatabase._();

  static Database? _db;
  static const _assetPath = 'assets/database/myarrows.db';
  static const _dbFileName = 'myarrows.db';

  static Future<Database> get instance async {
    _db ??= await _open();
    return _db!;
  }

  static Future<void> init() async {
    await instance;
  }

  static Future<Database> _open() async {
    final dbPath = kIsWeb
        ? _dbFileName
        : join(
            (await getApplicationDocumentsDirectory()).path,
            _dbFileName,
          );

    final data = await rootBundle.load(_assetPath);
    await databaseFactory.writeDatabaseBytes(
      dbPath,
      data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
    );

    return openDatabase(
      dbPath,
      readOnly: true,
      singleInstance: true,
    );
  }
}
