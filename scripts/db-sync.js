import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const schemaPath = path.join(__dirname, '../schema.config.json');

export async function syncDatabase() {
  if (!process.env.DATABASE_URL || process.env.SKIP_DB_SYNC === 'true') {
    console.warn("⚠️ Auto-Schema Sync skipped (DATABASE_URL unset or SKIP_DB_SYNC=true).");
    return;
  }

  const { Client } = pg;
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000
  });

  try {
    await client.connect();
    console.log("✅ Auto-Schema Sync: Connected to Supabase PostgreSQL.");

    const schemaData = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
    const tables = schemaData.tables;

    for (const [tableName, columns] of Object.entries(tables)) {
      // Check if table exists
      const tableCheck = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        );
      `, [tableName]);

      if (!tableCheck.rows[0].exists) {
        console.log(`⚠️ Auto-Schema Sync: Table ${tableName} missing. Creating it now...`);
        let colsDef = [];
        for (const [colName, colType] of Object.entries(columns)) {
          colsDef.push(`"${colName}" ${colType}`);
        }
        const createQuery = `CREATE TABLE public."${tableName}" (${colsDef.join(', ')});`;
        await client.query(createQuery);
        
        // Enable RLS
        await client.query(`ALTER TABLE public."${tableName}" ENABLE ROW LEVEL SECURITY;`);

        const PUBLIC_READ_TABLES = new Set([
          'travelops_dest_countries',
          'travelops_dest_cities',
          'travelops_dest_objects',
          'travelops_tour_routes',
          'travelops_cruise_guides'
        ]);
        const SERVER_ONLY_TABLES = new Set(['travelops_email_secrets']);

        await client.query(`REVOKE ALL ON public."${tableName}" FROM anon;`);
        await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON public."${tableName}" TO service_role;`);

        if (SERVER_ONLY_TABLES.has(tableName)) {
          await client.query(`REVOKE ALL ON public."${tableName}" FROM authenticated;`);
          console.log(`✅ Auto-Schema Sync: Server-only table ${tableName} created with strict service_role access.`);
          continue;
        }

        // Only public Knowledge Base / Cruise Sales Guide catalogs allow anonymous read
        if (PUBLIC_READ_TABLES.has(tableName)) {
          await client.query(`GRANT SELECT ON public."${tableName}" TO anon;`);
          await client.query(`CREATE POLICY "Allow public read access to ${tableName}" ON public."${tableName}" FOR SELECT TO anon USING (true);`);
        }
        await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON public."${tableName}" TO authenticated;`);
        await client.query(`CREATE POLICY "Allow authenticated full access to ${tableName}" ON public."${tableName}" FOR ALL TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);`);
        
        console.log(`✅ Auto-Schema Sync: Table ${tableName} created and permissions granted successfully!`);
      } else {
        // Table exists, check columns
        const colCheck = await client.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = $1;
        `, [tableName]);
        
        const existingCols = colCheck.rows.map(r => r.column_name);
        let addedCols = 0;
        
        for (const [colName, colType] of Object.entries(columns)) {
          if (!existingCols.includes(colName)) {
            try {
              await client.query(`ALTER TABLE public."${tableName}" ADD COLUMN "${colName}" ${colType};`);
              console.log(`✅ Auto-Schema Sync: Added missing column "${colName}" to ${tableName}.`);
              addedCols++;
            } catch (err) {
              console.error(`❌ Auto-Schema Sync: Failed to add column "${colName}": ${err.message}`);
            }
          }
        }
        if (addedCols > 0) {
          console.log(`✅ Auto-Schema Sync: Table ${tableName} updated.`);
        }
      }
    }
    
    console.log("🎉 Auto-Schema Sync: Database schema is up to date!");
  } catch (error) {
    console.error("❌ Auto-Schema Sync failed:", error.message);
  } finally {
    await client.end();
  }
}

// Allow running manually via node scripts/db-sync.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  syncDatabase();
}
