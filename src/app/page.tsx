import { Pool } from "pg";

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "kobo_db",
  password: "admin",
  port: 5432,
});

export default async function KoboPage() {
  const client = await pool.connect();
  const result = await client.query("SELECT * FROM kobo_data ORDER BY start DESC LIMIT 50");
  client.release();

  return (
    <div className="p-6">
        <h1>MOA woreda agriculture data kobo form with postgress database</h1>
      <h1 className="text-2xl font-bold mb-4">Kobo Data</h1>
      <table className="table-auto border border-gray-300 w-full">
        <thead>
          <tr>
            <th className="border px-2">Full Name</th>
            <th className="border px-2">Region</th>
            <th className="border px-2">Zone</th>
            <th className="border px-2">Woreda</th>
            <th className="border px-2">Total Land</th>
            <th className="border px-2">Average Farm</th>
            <th className="border px-2">land covered by forest</th>
            <th className="border px-2">land used for grazing</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row: any) => (
            <tr key={row.id}>
              <td className="border px-2">{row.full_name}</td>
              <td className="border px-2">{row.region}</td>
              <td className="border px-2">{row.zone}</td>
              <td className="border px-2">{row.woreda}</td>
              <td className="border px-2">{row.total_land_area}</td>
              <td className="border px-2">{row.average_farm_size}</td>
              <td className="border px-2">{row.land_covered_by_forest}</td>
              <td className="border px-2">{row.land_used_for_grazing}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
