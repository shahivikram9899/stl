# STL Visualizer

Interactive data-structure and algorithm visualizations powered by a C engine, a Flask API, and a modular static frontend.

## Stack

- Core logic: C
- API layer: Flask
- Frontend: HTML, CSS, vanilla JavaScript modules

## Current Visualizations

- Vector operations
- Stack operations
- Queue operations
- Set operations
- Bubble sort
- BFS traversal
- DFS traversal
- Dijkstra shortest path

## Project Structure

```text
.
|-- backend/
|   `-- app.py
|-- frontend/
|   |-- assets/
|   |   |-- css/
|   |   |   `-- main.css
|   |   `-- js/
|   |       |-- api.js
|   |       |-- app.js
|   |       |-- config.js
|   |       |-- ui.js
|   |       `-- visualizers.js
|   `-- index.html
`-- DAA PROJECT/
    |-- *.c
    |-- *.h
    `-- stl_app
```

## Run Locally

1. Start the Flask API from the project root:

   ```bash
   python3 backend/app.py
   ```

2. Open [frontend/index.html](/Users/akhilrana/Downloads/stl-visualizer/frontend/index.html) in a browser.

The frontend expects the API at `http://127.0.0.1:5000` or the same host on port `5000`.

## Notes

- The frontend is now organized around small focused modules instead of one global script.
- Queue and set currently use stable fallback payloads from the backend because the C executable does not expose dedicated JSON for them yet.
- HashMap and tree routes are preserved at the API level but are not wired into the current UI.
