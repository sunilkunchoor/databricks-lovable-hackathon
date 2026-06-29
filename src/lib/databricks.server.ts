const GATEWAY = "https://connector-gateway.lovable.dev/databricks";
const WAREHOUSE_ID = "64438afb0cd7629b";

type StatementResponse = {
  statement_id: string;
  status: { state: string; error?: { message?: string } };
  manifest?: {
    schema: { columns: Array<{ name: string; type_name: string; position: number }> };
  };
  result?: { data_array?: string[][]; next_chunk_internal_link?: string };
};

export type Cell = string | number | boolean | null;

function coerce(value: string | null, type: string): Cell {
  if (value === null) return null;
  switch (type) {
    case "INT":
    case "LONG":
    case "BIGINT":
    case "SHORT":
      return Number(value);
    case "FLOAT":
    case "DOUBLE":
    case "DECIMAL":
      return parseFloat(value);
    case "BOOLEAN":
      return value === "true";
    default:
      return value;
  }
}

export async function runQuery<T extends Record<string, Cell> = Record<string, Cell>>(
  sql: string,
): Promise<T[]> {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const dbxKey = process.env.DATABRICKS_API_KEY;
  if (!lovableKey || !dbxKey) {
    throw new Error("Databricks gateway credentials are not configured");
  }

  const res = await fetch(`${GATEWAY}/2.0/sql/statements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": dbxKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      warehouse_id: WAREHOUSE_ID,
      statement: sql,
      wait_timeout: "30s",
      disposition: "INLINE",
      format: "JSON_ARRAY",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Databricks gateway error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = (await res.json()) as StatementResponse;
  if (data.status.state !== "SUCCEEDED") {
    throw new Error(
      `Databricks query failed (${data.status.state}): ${data.status.error?.message ?? "unknown"}`,
    );
  }

  const cols = data.manifest?.schema.columns ?? [];
  const rows = data.result?.data_array ?? [];
  return rows.map((r) => {
    const obj: Record<string, unknown> = {};
    cols.forEach((c, i) => {
      obj[c.name] = coerce(r[i] ?? null, c.type_name);
    });
    return obj as T;
  });
}
