from pyspark.sql import SparkSession
from pyspark.sql.types import StructType, StructField, StringType, DoubleType, IntegerType, TimestampType
import random
from datetime import datetime, timedelta

# Initialize Spark Session (automatically available as 'spark' in Databricks notebooks)
spark = SparkSession.builder.appName("AEGIS_Data_Generator").getOrCreate()

# Configuration
CATALOG_NAME = "alien_contact"
SCHEMA_NAME = "telemetry"
TABLE_NAME = "sightings"

# 1. Define Schema
schema = StructType([
    StructField("sighting_id", StringType(), False),
    StructField("timestamp", TimestampType(), False),
    StructField("location", StringType(), True),
    StructField("craft_type", StringType(), True),
    StructField("credibility_score", DoubleType(), True),
    StructField("status", StringType(), True),
    StructField("species_class", StringType(), True),
    StructField("threat_level", IntegerType(), True)
])

# 2. Generate Fake Data
def generate_fake_data(num_records=1000):
    species_list = ["Grothemid", "Feruvakar", "Zeluvarid", "Lumavrexian", "Torquenoid", "Eluvaxian", "Aylunvarian", "Quilarath", "Speluvrakian", "Emovulexian", "Prothulax", "Phrendolin"]
    craft_types = ["Saucer", "Orb", "Cigar", "Cube", "Tic-Tac", "Unknown"]
    locations = ["NY", "TX", "CA", "IN", "SG", "UK", "AU", "FL", "CA-ON"]
    statuses = ["UNVERIFIED", "CONFIRMED", "DEBUNKED", "INVESTIGATING"]
    
    data = []
    base_time = datetime.now()
    
    for i in range(num_records):
        data.append((
            f"AEGIS-{random.randint(10000, 99999)}",
            base_time - timedelta(days=random.randint(0, 365), hours=random.randint(0, 23)),
            random.choice(locations),
            random.choice(craft_types),
            round(random.uniform(0.01, 0.99), 2),
            random.choice(statuses),
            random.choice(species_list),
            random.randint(1, 5)
        ))
    return data

# 3. Create DataFrame and Write to Unity Catalog
print(f"Generating fake telemetry data...")
fake_records = generate_fake_data(500)
df = spark.createDataFrame(fake_records, schema=schema)

print(f"Writing to Unity Catalog: {CATALOG_NAME}.{SCHEMA_NAME}.{TABLE_NAME}")
spark.sql(f"CREATE CATALOG IF NOT EXISTS {CATALOG_NAME}")
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG_NAME}.{SCHEMA_NAME}")

# Save as Delta Table
df.write \
  .format("delta") \
  .mode("overwrite") \
  .saveAsTable(f"{CATALOG_NAME}.{SCHEMA_NAME}.{TABLE_NAME}")

print("Data generation complete! The backend is now seeded.")
