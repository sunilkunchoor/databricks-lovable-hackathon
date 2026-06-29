import { createServerFn } from "@tanstack/react-start";
import { runQuery } from "./databricks.server";

const SCHEMA = "lovable_hackathon.alien_contact";

export const getThreatMapData = createServerFn({ method: "GET" }).handler(async () => {
  const [kpiUnresolved, kpiThreat, kpiAgents, kpiWitness, sightings, speciesChart] =
    await Promise.all([
      runQuery<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${SCHEMA}.encounters WHERE classification = 'Inconclusive'`,
      ),
      runQuery<{ n: number }>(`SELECT MAX(threat_level) AS n FROM ${SCHEMA}.star_systems`),
      runQuery<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${SCHEMA}.agents WHERE division = 'Field Ops'`,
      ),
      runQuery<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${SCHEMA}.abductees WHERE credibility > 8`,
      ),
      runQuery<{
        sighting_id: number;
        sighting_date: string;
        location: string;
        craft_type: string;
        credibility_score: number;
        confirmed: boolean;
      }>(
        `SELECT sighting_id, sighting_date, location, craft_type, credibility_score, confirmed
         FROM ${SCHEMA}.sightings ORDER BY sighting_date DESC LIMIT 60`,
      ),
      runQuery<{ species: string; hostility: string; encounters: number }>(
        `SELECT s.name AS species, s.hostility, COUNT(e.encounter_id) AS encounters
         FROM ${SCHEMA}.species s
         LEFT JOIN ${SCHEMA}.encounters e ON e.species_id = s.species_id
         GROUP BY s.name, s.hostility
         ORDER BY encounters DESC LIMIT 12`,
      ),
    ]);

  return {
    kpis: {
      unresolved: Number(kpiUnresolved[0]?.n ?? 0),
      maxThreat: Number(kpiThreat[0]?.n ?? 0),
      activeAgents: Number(kpiAgents[0]?.n ?? 0),
      highCredibility: Number(kpiWitness[0]?.n ?? 0),
    },
    sightings,
    speciesChart,
  };
});

export const getSignals = createServerFn({ method: "GET" }).handler(async () => {
  return runQuery<{
    signal_id: number;
    designation: string;
    frequency_mhz: number;
    signal_type: string;
    decoded: boolean;
  }>(
    `SELECT signal_id, designation, frequency_mhz, signal_type, decoded
     FROM ${SCHEMA}.signals ORDER BY signal_id`,
  );
});

export const getRandomFieldReport = createServerFn({ method: "GET" })
  .inputValidator((d: { signalId: number }) => d)
  .handler(async ({ data }) => {
    // signals don't link to encounters in schema; pick a stable pseudo-related report
    const rows = await runQuery<{ title: string; body: string; encounter_id: number }>(
      `SELECT title, body, encounter_id FROM ${SCHEMA}.field_reports
       ORDER BY abs(hash(CAST(report_id AS STRING))) LIMIT 1 OFFSET ${data.signalId % 50}`,
    );
    return rows[0] ?? null;
  });

export const searchEntities = createServerFn({ method: "GET" })
  .inputValidator((d: { q: string }) => d)
  .handler(async ({ data }) => {
    const q = data.q.replace(/[%_\\']/g, "").slice(0, 40);
    if (!q) return [] as Array<{ kind: string; id: number; label: string; sub: string }>;
    const like = `%${q}%`;
    const [agents, abductees] = await Promise.all([
      runQuery<{ agent_id: number; name: string; division: string }>(
        `SELECT agent_id, name, division FROM ${SCHEMA}.agents
         WHERE lower(name) LIKE lower('${like}') LIMIT 6`,
      ),
      runQuery<{ abductee_id: number; name: string; region: string }>(
        `SELECT abductee_id, name, region FROM ${SCHEMA}.abductees
         WHERE lower(name) LIKE lower('${like}') LIMIT 6`,
      ),
    ]);
    return [
      ...agents.map((a) => ({
        kind: "Agent",
        id: a.agent_id,
        label: a.name,
        sub: a.division,
      })),
      ...abductees.map((a) => ({
        kind: "Abductee",
        id: a.abductee_id,
        label: a.name,
        sub: a.region,
      })),
    ];
  });

export const getObservabilityData = createServerFn({ method: "GET" }).handler(async () => {
  const [witness, signals, sightings, agents, artifacts, reports, latest] = await Promise.all([
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.witness_statements`),
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.signals`),
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.sightings`),
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.agents`),
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.artifacts`),
    runQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM ${SCHEMA}.field_reports`),
    runQuery<{ ts: string }>(`SELECT CURRENT_TIMESTAMP() AS ts`),
  ]);
  return {
    witnessRows: Number(witness[0]?.n ?? 0),
    signalsRows: Number(signals[0]?.n ?? 0),
    sightingsRows: Number(sightings[0]?.n ?? 0),
    agentsCount: Number(agents[0]?.n ?? 0),
    artifactsCount: Number(artifacts[0]?.n ?? 0),
    reportsRows: Number(reports[0]?.n ?? 0),
    vaultCapacity: 200,
    gatewayTs: String(latest[0]?.ts ?? new Date().toISOString()),
  };
});


export const getSpeciesCatalog = createServerFn({ method: "GET" }).handler(async () => {
  return runQuery<{
    species_id: number;
    name: string;
    biology_type: string;
    tech_level: number;
    avg_height_cm: number;
    hostility: string;
  }>(
    `SELECT species_id, name, biology_type, tech_level, avg_height_cm, hostility
     FROM ${SCHEMA}.species ORDER BY name`,
  );
});

export const getSpeciesProfile = createServerFn({ method: "GET" })
  .inputValidator((d: { speciesId: number }) => d)
  .handler(async ({ data }) => {
    const id = Number(data.speciesId);
    const [species, system, encCount] = await Promise.all([
      runQuery<{
        species_id: number;
        name: string;
        biology_type: string;
        tech_level: number;
        avg_height_cm: number;
        hostility: string;
        system_id: number;
      }>(
        `SELECT species_id, name, biology_type, tech_level, avg_height_cm, hostility, system_id
         FROM ${SCHEMA}.species WHERE species_id = ${id} LIMIT 1`,
      ),
      runQuery<{
        system_id: number;
        name: string;
        constellation: string;
        distance_ly: number;
        threat_level: number;
      }>(
        `SELECT ss.system_id, ss.name, ss.constellation, ss.distance_ly, ss.threat_level
         FROM ${SCHEMA}.star_systems ss
         JOIN ${SCHEMA}.species s ON s.system_id = ss.system_id
         WHERE s.species_id = ${id} LIMIT 1`,
      ),
      runQuery<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${SCHEMA}.encounters WHERE species_id = ${id}`,
      ),
    ]);
    return {
      species: species[0] ?? null,
      origin: system[0] ?? null,
      encounters: Number(encCount[0]?.n ?? 0),
    };
  });

export const copilotSynthesize = createServerFn({ method: "GET" })
  .inputValidator((d: { q: string }) => d)
  .handler(async ({ data }) => {
    const q = data.q.replace(/[%_\\']/g, "").trim().slice(0, 60);
    if (!q) return { kind: "empty" as const };
    const like = `%${q}%`;

    const [abductees, systems] = await Promise.all([
      runQuery<{ abductee_id: number; name: string; region: string; credibility: number }>(
        `SELECT abductee_id, name, region, credibility FROM ${SCHEMA}.abductees
         WHERE lower(name) LIKE lower('${like}') LIMIT 1`,
      ),
      runQuery<{
        system_id: number;
        name: string;
        constellation: string;
        distance_ly: number;
        threat_level: number;
      }>(
        `SELECT system_id, name, constellation, distance_ly, threat_level
         FROM ${SCHEMA}.star_systems
         WHERE lower(name) LIKE lower('${like}') LIMIT 1`,
      ),
    ]);

    if (abductees[0]) {
      const a = abductees[0];
      const [statements, reports] = await Promise.all([
        runQuery<{ statement: string; recorded_on: string }>(
          `SELECT statement, recorded_on FROM ${SCHEMA}.witness_statements
           WHERE abductee_id = ${a.abductee_id}
           ORDER BY recorded_on DESC LIMIT 3`,
        ).catch(() => []),
        runQuery<{ title: string; body: string }>(
          `SELECT title, body FROM ${SCHEMA}.field_reports
           WHERE lower(body) LIKE lower('%${a.name.replace(/'/g, "")}%')
              OR lower(title) LIKE lower('%${a.name.replace(/'/g, "")}%')
           LIMIT 2`,
        ).catch(() => []),
      ]);
      return {
        kind: "abductee" as const,
        subject: a,
        statements,
        reports,
      };
    }

    if (systems[0]) {
      const s = systems[0];
      const reports = await runQuery<{ title: string; body: string }>(
        `SELECT title, body FROM ${SCHEMA}.field_reports
         WHERE lower(body) LIKE lower('%${s.name.replace(/'/g, "")}%')
            OR lower(title) LIKE lower('%${s.name.replace(/'/g, "")}%')
         LIMIT 3`,
      ).catch(() => []);
      const statements = await runQuery<{ statement: string; recorded_on: string }>(
        `SELECT ws.statement, ws.recorded_on
         FROM ${SCHEMA}.witness_statements ws
         WHERE lower(ws.statement) LIKE lower('%${s.name.replace(/'/g, "")}%')
         ORDER BY ws.recorded_on DESC LIMIT 2`,
      ).catch(() => []);
      return {
        kind: "system" as const,
        subject: s,
        reports,
        statements,
      };
    }

    return { kind: "none" as const, q };
  });

export const getGalaxyMap = createServerFn({ method: "GET" }).handler(async () => {
  return runQuery<{
    system_id: number;
    name: string;
    constellation: string;
    distance_ly: number;
    threat_level: number;
    num_planets: number;
  }>(
    `SELECT system_id, name, constellation, distance_ly, threat_level,
            COALESCE(num_planets, 1) AS num_planets
     FROM ${SCHEMA}.star_systems
     ORDER BY distance_ly`,
  );
});

export const getSystemSpecies = createServerFn({ method: "GET" })
  .inputValidator((d: { systemId: number }) => d)
  .handler(async ({ data }) => {
    const id = Number(data.systemId);
    return runQuery<{
      species_id: number;
      name: string;
      biology_type: string;
      hostility: string;
      tech_level: number;
    }>(
      `SELECT species_id, name, biology_type, hostility, tech_level
       FROM ${SCHEMA}.species WHERE system_id = ${id} ORDER BY name`,
    );
  });

export const getInterrogationCases = createServerFn({ method: "GET" }).handler(async () => {
  return runQuery<{
    abductee_id: number;
    name: string;
    age: number | null;
    region: string;
    credibility: number;
    statement: string;
    recorded_on: string;
  }>(
    `SELECT a.abductee_id, a.name, a.age, a.region, a.credibility,
            ws.body AS statement, CAST(current_timestamp() AS STRING) AS recorded_on
     FROM ${SCHEMA}.abductees a
     JOIN ${SCHEMA}.witness_statements ws ON ws.abductee_id = a.abductee_id
     ORDER BY RAND() LIMIT 30`,
  );
});



