#include "engine.hpp"
#include <string>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define ARCADE_WASM_EXPORT extern "C" EMSCRIPTEN_KEEPALIVE
#else
#define ARCADE_WASM_EXPORT extern "C"
#endif

namespace {
// Static response buffer avoids per-call heap leaks across the WASM/JS boundary.
std::string g_wasm_response_buffer;
} // namespace

ARCADE_WASM_EXPORT const char* arcade_process_json(const char* input_json) {
    if (!input_json) {
        g_wasm_response_buffer = "{\"status\":\"error\",\"task\":\"unknown\",\"message\":\"Null input pointer\"}";
        return g_wasm_response_buffer.c_str();
    }

    arcade::ComputationEngine engine;
    auto response = engine.process_raw(input_json);
    g_wasm_response_buffer = response.to_json();
    return g_wasm_response_buffer.c_str();
}
