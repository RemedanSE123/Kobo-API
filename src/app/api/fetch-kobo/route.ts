import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "kobo_db",
  password: "admin",
  port: 5432,
});

const KOBO_API_URL = "https://kf.kobotoolbox.org/api/v2/assets/aAU2bzBXuCX3TyJvCV2DpY/data/";
const KOBO_API_TOKEN = "d4935f6157f46fa24157a76474d4c26199463794";

export async function GET() {
  let client;
  try {
    console.log('=== Starting Kobo API Fetch ===');
    
    // Test Kobo API connection first
    console.log('Fetching from Kobo API...');
    
    const res = await fetch(KOBO_API_URL, {
      headers: {
        Authorization: `Token ${KOBO_API_TOKEN}`,
        'Accept': 'application/json',
        'User-Agent': 'Kobo-Dashboard/1.0'
      },
    });

    console.log('Kobo API response status:', res.status);
    console.log('Kobo API response ok:', res.ok);
    
    const responseText = await res.text();
    console.log('Kobo API response length:', responseText.length);

    // Check if response is HTML (error page)
    if (responseText.trim().startsWith('<!DOCTYPE') || responseText.includes('<html')) {
      console.error('Kobo API returned HTML instead of JSON.');
      console.error('First 500 chars of HTML:', responseText.substring(0, 500));
      
      // Try to follow redirect or handle HTML response
      if (res.status === 200 && responseText.includes('redirect')) {
        // It might be a redirect page, try to extract the redirect URL
        const redirectMatch = responseText.match(/window\.location\.href\s*=\s*["']([^"']+)["']/);
        if (redirectMatch) {
          console.log('Found redirect URL:', redirectMatch[1]);
          // You might want to follow the redirect here
        }
      }
      
      throw new Error(`Kobo API returned HTML content. Status: ${res.status}`);
    }

    // Try to parse as JSON
    let data;
    try {
      data = JSON.parse(responseText);
      console.log('✅ Successfully parsed JSON response');
    } catch (parseError) {
      console.error('Failed to parse Kobo API response as JSON:', parseError);
      console.error('Response content (first 500 chars):', responseText.substring(0, 500));
      throw new Error(`Invalid JSON response from Kobo API. Status: ${res.status}`);
    }

    if (!res.ok) {
      console.error('Kobo API error response:', data);
      throw new Error(`Kobo API returned ${res.status}: ${JSON.stringify(data)}`);
    }

    console.log('Kobo API data received, results count:', data.results?.length || 0);

    // Test database connection
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('Database connected successfully');

    // Test a simple query first
    await client.query('SELECT 1 as test');
    console.log('Database test query successful');

    let insertedCount = 0;
    
    if (data.results && data.results.length > 0) {
      console.log(`Processing ${data.results.length} results...`);
      
      for (const [index, item] of data.results.entries()) {
        try {
          console.log(`Processing item ${index + 1}/${data.results.length}`);
          
          const query = `
            INSERT INTO kobo_data (
              formhub_uuid, start, "end", deviceid, full_name, date_of_data_collection,
              contact_information, region, zone, woreda,
              total_land_area, land_covered_by_forest, land_used_for_grazing,
              average_farm_size, instance_id, submission_status
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            ON CONFLICT (instance_id) DO NOTHING
          `;

          const values = [
            item["formhub/uuid"] || null,
            item.start || null,
            item.end || null,
            item.deviceid || null,
            item["group_tb19q41/Full_Name"] || null,
            item["group_tb19q41/Date_of_Data_Collection"] || null,
            item["group_tb19q41/Contact_Information"] || null,
            item["group_gn93v47/region"] || null,
            item["group_gn93v47/zone"] || null,
            item["group_gn93v47/woreda"] || null,
            item["group_ub8oj58/Total_land_area_of_the_woreda"] || null,
            item["group_ub8oj58/Land_covered_by_forest"] || null,
            item["group_ub8oj58/Land_used_for_grazing"] || null,
            item["group_ub8oj58/Average_farm_size"] || null,
            item["meta/instanceID"] || null,
            item._status || null
          ];

          const result = await client.query(query, values);
          if (result.rowCount && result.rowCount > 0) {
            insertedCount++;
            console.log(`✅ Inserted item ${index + 1}`);
          } else {
            console.log(`ℹ️ Item ${index + 1} already exists or was not inserted`);
          }
        } catch (itemError) {
          console.error(`❌ Error inserting item ${index + 1}:`, itemError);
          // Continue with next item
        }
      }
    } else {
      console.log('No results found in Kobo API response');
    }

    console.log(`✅ Inserted ${insertedCount} new records out of ${data.results?.length || 0} total`);

    return NextResponse.json({ 
      success: true, 
      inserted: insertedCount,
      totalResults: data.results?.length || 0,
      message: `Successfully processed ${data.results?.length || 0} results, inserted ${insertedCount} new records`
    });

  } catch (err) {
    console.error('=== ERROR in GET function ===');
    console.error('Error details:', err);
    
    const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
    
    console.error('Error message:', errorMessage);

    return NextResponse.json({ 
      success: false, 
      error: errorMessage,
      timestamp: new Date().toISOString()
    }, { status: 500 });
    
  } finally {
    // Always release the client connection
    if (client) {
      try {
        client.release();
        console.log('Database connection released');
      } catch (releaseError) {
        console.error('Error releasing database connection:', releaseError);
      }
    }
    console.log('=== Kobo API Fetch Completed ===\n');
  }
}