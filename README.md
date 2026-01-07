# CodeImpact – Change Impact Analyzer

## 1. High-Level Architecture
The system follows a modular architecture separating the visualization (Frontend), API handling (Backend), and the core logic (Analysis Engine).

```mermaid
graph TD
    User[Developer] -->|Interacts| UI[Frontend Dashboard (Next.js)]
    UI -->|API Calls| API[Backend API (Node.js/Express)]
    
    subgraph "Core Logic"
        API -->|Invokes| Ingest[Ingestion Module]
        API -->|Invokes| Parser[AST Parser]
        API -->|Invokes| GraphBuilder[Dependency Graph Builder]
        API -->|Invokes| RiskEngine[Risk Scoring Engine]
    end
    
    subgraph "Data Storage"
        GraphBuilder -->|Stores/Reads| DB[(MongoDB)]
        RiskEngine -->|Stores/Reads| DB
    end

    Ingest -->|Reads| FS[Local File System / Git Repo]
```

## 2. Component Explanation
1.  **Frontend (Dashboard)**: 
    -   Built with **Next.js**.
    -   Displays the dependency graph (using **React Flow** or **D3.js**).
    -   Shows risk reports and impact lists.
2.  **Backend API**: 
    -   **Node.js + Express**.
    -   Handles requests from the UI.
    -   Orchestrates the analysis modules.
3.  **Analysis Engine**:
    -   **Ingestion**: Scans the directory using `glob`.
    -   **Parser**: Uses `acorn` or `@babel/parser` to generate Abstract Syntax Trees (AST) from JavaScript/TypeScript files to detect imports and exports.
    -   **Graph Builder**: specific logic to map `File A -> imports -> File B`.
    -   **Risk Scoring**: Calculates risk based on depth of dependencies and (future) git history/test coverage.
4.  **Database**:
    -   **MongoDB**: Stores the file metadata, dependency edges, and pre-calculated risk scores.

## 3. Data Flow
1.  **Ingestion**: User provides a folder path. System scans all `.js/.ts` files.
2.  **Parsing**: Each file is parsed to find `import ... from '...'` statements.
3.  **Graph Construction**: 
    -   Node = File.
    -   Edge = Import relationship.
    -   Graph is saved to MongoDB.
4.  **Impact Query**:
    -   User selects "File X".
    -   System queried the graph: "Who imports File X?" (Reverse Dependency).
    -   Recursively checks direct and indirect dependents.
5.  **Scoring**: The engine computes a score based on the count of dependents and other factors.
6.  **Visualization**: JSON response sent to Frontend to render the graph nodes and edges.

## 4. Technology Stack
-   **Frontend**: Next.js, TailwindCSS, Lucide React (Icons), React Flow (Graph Viz).
-   **Backend**: Node.js, Express.
-   **Database**: MongoDB (via Mongoose).
-   **Analysis Tools**: 
    -   `glob` (file finding)
    -   `acorn` (AST parsing)
    -   `simple-git` (Git history analysis)
    -   `mongoose` (Data modeling)
