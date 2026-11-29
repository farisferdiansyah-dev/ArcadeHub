#ifndef ARCADE_ENGINE_HPP
#define ARCADE_ENGINE_HPP

#include "json.hpp"
#include <string>
#include <string_view>

namespace arcade {

struct EngineResponse {
    bool success{false};
    std::string task{"unknown"};
    std::string message;
    JsonObject payload;

    std::string to_json() const;
};

class ComputationEngine {
public:
    static constexpr const char* VERSION = "0.1.0-m0";

    EngineResponse process(const JsonValue& input);
    EngineResponse process_raw(std::string_view raw_json);
};

} // namespace arcade

#endif
