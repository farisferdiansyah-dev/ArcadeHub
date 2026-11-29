cmake_minimum_required(VERSION 3.20)
project(ArcadeEngine VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/bin)

# Engine Core Static Library
add_library(arcade_engine_core STATIC
    src/json.cpp
    src/analytics.cpp
    src/engine.cpp
)

target_include_directories(arcade_engine_core PUBLIC
    include
)

# Native CLI Executable vs Emscripten WebAssembly Target
if(EMSCRIPTEN)
    add_executable(arcade_engine_wasm
        src/wasm_bindings.cpp
    )
    target_link_libraries(arcade_engine_wasm PRIVATE
        arcade_engine_core
    )
    set_target_properties(arcade_engine_wasm PROPERTIES
        OUTPUT_NAME "arcade_engine"
        SUFFIX ".js"
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/../public/wasm"
    )
    target_link_options(arcade_engine_wasm PRIVATE
        "-O3"
        "-sWASM=1"
        "-sMODULARIZE=1"
        "-sEXPORT_ES6=1"
        "-sALLOW_MEMORY_GROWTH=1"
        "-sEXPORTED_FUNCTIONS=['_arcade_process_json','_malloc','_free']"
        "-sEXPORTED_RUNTIME_METHODS=['ccall','cwrap','UTF8ToString']"
    )
else()
    add_executable(arcade_engine
        src/main.cpp
    )
    target_link_libraries(arcade_engine PRIVATE
        arcade_engine_core
    )

    # Unit Testing via GoogleTest (native host only)
    option(BUILD_TESTS "Build GoogleTest suite" ON)
    if(BUILD_TESTS)
        enable_testing()
        add_subdirectory(tests)
    endif()
endif()
