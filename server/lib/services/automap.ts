import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

import { query } from "@/lib/db";

const PG_TO_TS_TYPE_MAP: Record<string, string> = {
  uuid: "string",
  text: "string",
  date: "string",
  time: "string",
  timestamp: "string",
  timestamptz: "string",
  integer: "number",
  int: "number",
  int4: "number",
  int8: "number",
  smallint: "number",
  numeric: "number",
  "double precision": "number",
  real: "number",
  boolean: "boolean",
  jsonb: "Record<string, unknown> | unknown[]",
  json: "Record<string, unknown> | unknown[]",
};

export type ColumnMeta = {
  name: string;
  pg_type: string;
  nullable: boolean;
  has_default: boolean;
  is_primary_key: boolean;
  references: string | null;
};

export type TableMeta = { name: string; columns: ColumnMeta[] };
export type SchemaSnapshot = { enums: Record<string, string[]>; tables: Record<string, TableMeta> };

export type ReflectedTable = {
  columns: Array<{ name: string; type: string; nullable: boolean; primary_key: boolean }>;
  foreign_keys: Array<{ constrained_columns: string[]; referred_table: string; referred_columns: string[] }>;
  automap_class_available: boolean;
};

function migrationsDir(): string {
  return path.join(process.cwd(), "supabase", "migrations");
}

export function parseMigrations(): SchemaSnapshot {
  const enums: Record<string, string[]> = {};
  const tables: Record<string, TableMeta> = {};
  const dir = migrationsDir();
  if (!existsSync(dir)) return { enums, tables };

  const sqlFiles = readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const fullSql = sqlFiles.map((file) => readFileSync(path.join(dir, file), "utf-8")).join("\n");

  const enumPattern = /CREATE\s+TYPE\s+(?:public\.)?(\w+)\s+AS\s+ENUM\s*\(([^)]+)\)/gi;
  let enumMatch: RegExpExecArray | null;
  while ((enumMatch = enumPattern.exec(fullSql)) !== null) {
    const values = enumMatch[2]
      .split(",")
      .map((value) => value.trim().replace(/^'|'$/g, ""))
      .filter(Boolean);
    enums[enumMatch[1]] = values;
  }

  const tablePattern =
    /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+(?:public\.)?(\w+)\s*\((.*?)\n\);/gis;
  let tableMatch: RegExpExecArray | null;
  while ((tableMatch = tablePattern.exec(fullSql)) !== null) {
    const tableName = tableMatch[1];
    const body = tableMatch[2];
    const columns: ColumnMeta[] = [];

    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/,$/, "");
      if (!line || line.startsWith("--")) continue;
      if (/^(UNIQUE|PRIMARY\s+KEY|CONSTRAINT|FOREIGN\s+KEY|CHECK)\b/i.test(line)) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 2) continue;

      const colName = parts[0].replace(/^"|"$/g, "");
      const colTypeRaw = parts[1].split("(")[0].toLowerCase();
      const rest = parts.slice(2).join(" ");
      const restUpper = rest.toUpperCase();
      const refMatch = /REFERENCES\s+(?:public\.)?(\w+\([^)]+\))/i.exec(rest);

      columns.push({
        name: colName,
        pg_type: colTypeRaw,
        nullable: !restUpper.includes("NOT NULL") && !restUpper.includes("PRIMARY KEY"),
        has_default: restUpper.includes("DEFAULT"),
        is_primary_key: restUpper.includes("PRIMARY KEY"),
        references: refMatch ? refMatch[1] : null,
      });
    }

    tables[tableName] = { name: tableName, columns };
  }

  return { enums, tables };
}

export function generateTypescriptTypes(): string {
  const snapshot = parseMigrations();
  const lines: string[] = [
    "// Auto-generated from supabase/migrations by lib/services/automap.ts",
    "export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];",
    "",
    "export interface Database {",
    "  public: {",
    "    Tables: {",
  ];

  for (const tableName of Object.keys(snapshot.tables).sort()) {
    const table = snapshot.tables[tableName];
    lines.push(`      ${tableName}: {`);
    for (const mode of ["Row", "Insert", "Update"] as const) {
      lines.push(`        ${mode}: {`);
      for (const col of table.columns) {
        const tsType = pgToTs(col.pg_type, snapshot.enums);
        if (mode === "Row") {
          const nullable = col.nullable ? " | null" : "";
          lines.push(`          ${col.name}: ${tsType}${nullable};`);
        } else if (mode === "Insert") {
          const optional = col.nullable || col.has_default ? "?" : "";
          const nullable = col.nullable ? " | null" : "";
          lines.push(`          ${col.name}${optional}: ${tsType}${nullable};`);
        } else {
          const nullable = col.nullable ? " | null" : "";
          lines.push(`          ${col.name}?: ${tsType}${nullable};`);
        }
      }
      lines.push("        };");
    }
    lines.push("      };");
  }

  lines.push("    };", "    Enums: {");
  for (const enumName of Object.keys(snapshot.enums).sort()) {
    const values = snapshot.enums[enumName].map((value) => `"${value}"`).join(" | ");
    lines.push(`      ${enumName}: ${values};`);
  }
  lines.push("    };", "  };", "}", "");

  return lines.join("\n");
}

function pgToTs(pgType: string, enums: Record<string, string[]>): string {
  if (pgType in enums) return `Database["public"]["Enums"][${JSON.stringify(pgType)}]`;
  return PG_TO_TS_TYPE_MAP[pgType] ?? "unknown";
}

type ColumnRow = { table_name: string; column_name: string; data_type: string; is_nullable: string };
type FkRow = {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
};
type FkAgg = { table_name: string; constrained: string[]; referred_table: string; referred: string[] };

export async function reflectLiveDatabase(): Promise<Record<string, ReflectedTable>> {
  const columns = await query<ColumnRow>(
    `select table_name, column_name, data_type, is_nullable
       from information_schema.columns
      where table_schema = 'public'
      order by table_name, ordinal_position`,
  );
  const fks = await query<FkRow>(
    `select tc.table_name, kcu.column_name, ccu.table_name as foreign_table_name,
            ccu.column_name as foreign_column_name
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
      where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`,
  );
  const pkRows = await query<{ table_name: string; column_name: string }>(
    `select tc.table_name, kcu.column_name
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
      where tc.constraint_type = 'PRIMARY KEY' and tc.table_schema = 'public'`,
  );
  const pkSet = new Set(pkRows.map((row) => `${row.table_name}.${row.column_name}`));

  const fkMap = new Map<string, FkAgg>();
  for (const fk of fks) {
    const key = `${fk.table_name}.${fk.foreign_table_name}`;
    const agg = fkMap.get(key) ?? {
      table_name: fk.table_name,
      constrained: [],
      referred_table: fk.foreign_table_name,
      referred: [],
    };
    agg.constrained.push(fk.column_name);
    agg.referred.push(fk.foreign_column_name);
    fkMap.set(key, agg);
  }

  const reflected: Record<string, ReflectedTable> = {};
  for (const column of columns) {
    const table = (reflected[column.table_name] ??= {
      columns: [],
      foreign_keys: [],
      automap_class_available: true,
    });
    table.columns.push({
      name: column.column_name,
      type: column.data_type,
      nullable: column.is_nullable === "YES",
      primary_key: pkSet.has(`${column.table_name}.${column.column_name}`),
    });
  }

  for (const agg of fkMap.values()) {
    reflected[agg.table_name]?.foreign_keys.push({
      constrained_columns: agg.constrained,
      referred_table: agg.referred_table,
      referred_columns: agg.referred,
    });
  }

  return reflected;
}

export async function verifySchemaMapping() {
  const snapshot = parseMigrations();
  const reflected = await reflectLiveDatabase();

  const sqlTables = new Set(Object.keys(snapshot.tables));
  const liveTables = new Set(Object.keys(reflected));

  const matched = [...sqlTables].filter((table) => liveTables.has(table)).sort();
  const missingInOrm = [...sqlTables].filter((table) => !liveTables.has(table)).sort();
  const missingInSql = [...liveTables].filter((table) => !sqlTables.has(table)).sort();

  const columnDiffs: Record<string, { only_in_sql: string[]; only_in_orm: string[] }> = {};
  for (const tableName of matched) {
    const sqlCols = new Set(snapshot.tables[tableName].columns.map((column) => column.name));
    const liveCols = new Set(reflected[tableName].columns.map((column) => column.name));
    const onlyInSql = [...sqlCols].filter((column) => !liveCols.has(column)).sort();
    const onlyInOrm = [...liveCols].filter((column) => !sqlCols.has(column)).sort();
    if (onlyInSql.length > 0 || onlyInOrm.length > 0) {
      columnDiffs[tableName] = { only_in_sql: onlyInSql, only_in_orm: onlyInOrm };
    }
  }

  const isSynced = missingInOrm.length === 0 && missingInSql.length === 0 && Object.keys(columnDiffs).length === 0;

  return {
    status: isSynced ? "synced" : "drift_detected",
    total_sql_tables: sqlTables.size,
    total_orm_tables: liveTables.size,
    matched_tables: matched,
    missing_in_orm: missingInOrm,
    missing_in_sql: missingInSql,
    column_diffs: columnDiffs,
    enums: snapshot.enums,
  };
}
