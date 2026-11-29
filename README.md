# ArcadeHub

ArcadeHub is a high-end web game aggregator platform powered by Next.js, Supabase, and a native C++20 computation engine.

## Prerequisites
- Node.js 22+ (tested with v24.22.1)
- CMake 3.20+ (tested with 4.4.4)
- MinGW-W64 GCC 14+ with C++20 support (tested with GCC 16.2.0)

## Quick Start

### 1. Build Native C++ Engine
```bash
cmake -B engine/build -S engine -G "MinGW Makefiles"
cmake --build engine/build -j
```

### 2. Run Tests
```bash
# Run C++ GoogleTest suite
./engine/bin/engine_test.exe

# Run Node.js & Frontend Vitest suite
npm test
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.
