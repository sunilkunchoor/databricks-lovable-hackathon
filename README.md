# 🛸 Project AEGIS: Extraterrestrial Threat & Intelligence Terminal

> **"Powered by Databricks, Project AEGIS is a tactical intelligence terminal featuring live UFO tracking, AI decryption, and an interactive 3D galaxy threat map."**

---

## 📖 Table of Contents
- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Hypothesis & Validation](#-hypothesis--validation)
- [Core Features](#-core-features)
- [Tech Stack](#-tech-stack)
- [Project Setup (Antigravity & Lovable)](#-project-setup-antigravity--lovable)
- [Environment Variables](#-environment-variables)

---

## 🌌 Overview
Project AEGIS is a highly classified, interactive Extraterrestrial Threat and Intelligence Terminal designed to monitor, analyze, and respond to global alien contact events. Powered by a robust **Databricks Unity Catalog** backend, the application seamlessly processes massive volumes of structured planetary telemetry and unstructured field reports in real-time. 

---

## 🎯 Problem Statement
Intelligence agencies struggle to connect scattered UFO sightings, encrypted signals, and messy field reports. Important data is siloed, making it difficult to spot global patterns or react quickly. Project AEGIS solves this by unifying all structured and unstructured data into a single, interactive command center, allowing analysts to visually track and resolve extraterrestrial threats in real-time.

## 🧪 Hypothesis & Validation Plan
**Hypothesis:** I believe that combining an interactive 3D threat map with an AI-powered decryption assistant will allow users to identify and resolve anomalous events significantly faster and more accurately than traditional, manual database querying. 

**Validation:** I plan to conduct simulated time-trials. I will measure the time it takes a user to perform a full investigation workflow (locating a threat, decrypting its associated signal, and logging a new field report) using the Project AEGIS UI, and compare it against the time it takes to perform those same actions using raw SQL queries in Databricks.

---

## 🚀 Core Features
1. **Global Threat Map:** Live UFO tracking and species analytics dashboard powered by live SQL queries.
2. **SIGINT Decryption Engine:** Simulated AI pipelines to decrypt intercepted alien communications and surface context from agent witness statements using RAG.
3. **Submit Sighting (Field Intake):** Interactive spatial map UI (`react-leaflet`) for operatives to drop pins and log geographic coordinates back to the database.
4. **Species Catalog:** Classified visual directory of known extraterrestrial biological entities.
5. **3D Galaxy Map:** A nested 3D WebGL scale (`Three.js`) plotting the known universe radially outward from Earth, color-coded by threat level.
6. **System Observability:** Data Engineering pipeline health monitoring, tracking unstructured text ETL and API latency to ensure mission readiness.

---

## 🛠 Tech Stack
* **Data & Backend:** Databricks Unity Catalog.
* **Frontend UI:** React, Tailwind CSS, shadcn/ui, Lucide Icons.
* **Spatial & 3D Visualization:** `react-leaflet`, `Three.js` (`@react-three/fiber`, `@react-three/drei`), `recharts`.
* **AI Tooling & Deployment:** UI generated via **Lovable**, project scaled, managed, and deployed via **Google Antigravity** IDE.

---

## 💻 Project Setup (Antigravity & Lovable)

This project leverages **Lovable** for rapid UI generation and the **Google Antigravity** agentic IDE for advanced backend syncing, complex logic, and local development. Follow these steps to spin up the command center locally.

### 1. Clone the Repository
```bash
git clone [https://github.com/yourusername/project-aegis.git](https://github.com/yourusername/project-aegis.git)
cd project-aegis
```

### 2. Generate Fake Data in Databricks
To fully populate the application dashboards, you can seed your Databricks Unity Catalog with synthetic data.
1. Create a new Notebook in your Databricks Workspace.
2. Copy and paste the contents of `scripts/databricks_data_generator.py`.
3. Run the notebook to generate the `alien_contact.telemetry.sightings` Delta table.

![Databricks Data Workflow](./screenshots/data.png)

### 3. Deploying to Vercel (Production)
Because this application relies on secure server functions to query Databricks (and power the Copilot chatbot), it cannot be hosted on GitHub Pages statically. We have pre-configured a GitHub Actions workflow to seamlessly deploy this app to Vercel.

1. Create a [Vercel account](https://vercel.com/) and install the Vercel CLI locally (`npm i -g vercel`).
2. Run `vercel login` and then `vercel link` in the root of the project to connect it to a Vercel project.
3. Once linked, grab the `projectId` and `orgId` from the generated `.vercel/project.json` file.
4. Go to your GitHub repository settings -> **Secrets and variables** -> **Actions** and add the following repository secrets:
   * `VERCEL_TOKEN`: Your Vercel personal access token (create one in your Vercel account settings).
   * `VERCEL_ORG_ID`: The `orgId` from step 3.
   * `VERCEL_PROJECT_ID`: The `projectId` from step 3.
5. In your Vercel project settings, ensure you also add the Databricks environment variables (`DATABRICKS_API_KEY` and `LOVABLE_API_KEY`) so the server functions have access to them in production!
6. Any push to the `main` branch will now automatically trigger a production build and deploy to Vercel.

### 3. Generate UI with Lovable
Use the Lovable UI generator to create the frontend for Project AEGIS:
1. Visit [https://lovable.dev/](https://lovable.dev/)
2. Use the Azure Databricks integration to connect your workspace
3. Input your project requirements and let Lovable generate the React/Tailwind UI
4. Connect the UI to your Databricks Unity Catalog backend

![Lovable UI Generation](./screenshots/lovable.png)

## 📋 Environment Variables
Create a `.env` file in the project root with the following variables:

```env
# Azure Databricks Connection
DATABRICKS_HOST=https://adb-...
DATABRICKS_TOKEN=dapi-...

# Unity Catalog Configuration
CATALOG_NAME=alien_contact
SCHEMA_NAME=telemetry
TABLE_NAME=sightings
```

## 🚀 Running Locally
```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```