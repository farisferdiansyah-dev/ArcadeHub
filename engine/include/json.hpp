#ifndef ARCADE_JSON_HPP
#define ARCADE_JSON_HPP

#include <string>
#include <vector>
#include <map>
#include <variant>
#include <optional>
#include <string_view>

namespace arcade {

struct JsonValue;

using JsonObject = std::map<std::string, JsonValue>;
using JsonArray = std::vector<JsonValue>;

struct JsonValue {
    std::variant<std::monostate, bool, double, std::string, JsonArray, JsonObject> data;

    bool is_null() const { return std::holds_alternative<std::monostate>(data); }
    bool is_bool() const { return std::holds_alternative<bool>(data); }
    bool is_number() const { return std::holds_alternative<double>(data); }
    bool is_string() const { return std::holds_alternative<std::string>(data); }
    bool is_array() const { return std::holds_alternative<JsonArray>(data); }
    bool is_object() const { return std::holds_alternative<JsonObject>(data); }

    double as_number(double def = 0.0) const {
        return is_number() ? std::get<double>(data) : def;
    }
    const std::string& as_string(const std::string& def = "") const {
        static const std::string empty;
        return is_string() ? std::get<std::string>(data) : (def.empty() ? empty : def);
    }
    const JsonObject& as_object() const {
        static const JsonObject empty;
        return is_object() ? std::get<JsonObject>(data) : empty;
    }
    const JsonArray& as_array() const {
        static const JsonArray empty;
        return is_array() ? std::get<JsonArray>(data) : empty;
    }

    bool contains(const std::string& key) const {
        if (!is_object()) return false;
        const auto& obj = std::get<JsonObject>(data);
        return obj.find(key) != obj.end();
    }

    const JsonValue& operator[](const std::string& key) const {
        static const JsonValue null_val;
        if (!is_object()) return null_val;
        const auto& obj = std::get<JsonObject>(data);
        auto it = obj.find(key);
        return it != obj.end() ? it->second : null_val;
    }

    const JsonValue& operator[](size_t index) const {
        static const JsonValue null_val;
        if (!is_array()) return null_val;
        const auto& arr = std::get<JsonArray>(data);
        return index < arr.size() ? arr[index] : null_val;
    }

    std::string serialize() const;
};

class JsonParser {
public:
    static constexpr size_t MAX_INPUT_SIZE = 10 * 1024 * 1024; // 10 MB
    static constexpr size_t MAX_RECURSION_DEPTH = 64;

    static std::optional<JsonValue> parse(std::string_view input);
};

} // namespace arcade

#endif
