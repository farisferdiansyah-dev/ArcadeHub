# Reproducible C++20 -> WebAssembly Build Script (Emscripten SDK)
$ErrorActionPreference = "Stop"

if (-not (Get-Command emcmake -ErrorAction SilentlyContinue)) {
    if (Test-Path "D:\tools\emsdk\emsdk_env.ps1") {
        & "D:\tools\emsdk\emsdk_env.ps1" | Out-Null
    } elseif (Test-Path "D:\tools\emsdk\upstream\emscripten\emcmake.bat") {
        $env:EMSDK = "D:/tools/emsdk"
        $env:PATH = "D:\tools\emsdk;D:\tools\emsdk\upstream\emscripten;$env:PATH"
    }
}

if (-not (Get-Command emcmake -ErrorAction SilentlyContinue)) {
    Write-Error "Emscripten (emcmake/emcc) is not installed on PATH. Install emsdk and activate it before running this script."
    exit 1
}

New-Item -ItemType Directory -Force -Path "public/wasm" | Out-Null
emcmake cmake -B engine/build-wasm -S engine -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build engine/build-wasm -j

Write-Host "WASM build complete:"
Get-ChildItem public/wasm/arcade_engine.* | Select-Object Name, Length
