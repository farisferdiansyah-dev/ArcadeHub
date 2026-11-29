#include "json.hpp"
#include <sstream>
#include <iomanip>
#include <cctype>
#include <charconv>

namespace arcade {

namespace {

void skip_whitespace(std::string_view s, size_t& pos) {
    while (pos < s.size() && std::isspace(static_cast<unsigned char>(s[pos]))) {
        ++pos;
    }
}

// Encodes a Unicode code point into UTF-8
void append_utf8(std::string& out, unsigned int cp) {
    if (cp <= 0x7F) {
        out += static_cast<char>(cp);
    } else if (cp <= 0x7FF) {
        out += static_cast<char>(0xC0 | ((cp >> 6) & 0x1F));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    } else if (cp <= 0xFFFF) {
        out += static_cast<char>(0xE0 | ((cp >> 12) & 0x0F));
        out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    } else if (cp <= 0x10FFFF) {
        out += static_cast<char>(0xF0 | ((cp >> 18) & 0x07));
        out += static_cast<char>(0x80 | ((cp >> 12) & 0x3F));
        out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    }
}

std::optional<std::string> parse_string(std::string_view s, size_t& pos) {
    if (pos >= s.size() || s[pos] != '"') return std::nullopt;
    ++pos; // skip opening quote
    std::string res;
    while (pos < s.size()) {
        char c = s[pos++];
        if (c == '"') return res;
        if (c == '\\') {
            if (pos >= s.size()) return std::nullopt;
            char esc = s[pos++];
            switch (esc) {
                case '"':
                case '\\':
                case '/':
                    res += esc;
                    break;
                case 'b':
                    res += '\b';
                    break;
                case 'f':
                    res += '\f';
                    break;
                case 'n':
                    res += '\n';
                    break;
                case 't':
                    res += '\t';
                    break;
                case 'r':
                    res += '\r';
                    break;
                case 'u': {
                    if (pos + 4 > s.size()) return std::nullopt;
                    unsigned int cp = 0;
                    for (int i = 0; i < 4; ++i) {
                        char h = s[pos++];
                        cp <<= 4;
                        if (h >= '0' && h <= '9') cp |= (h - '0');
                        else if (h >= 'a' && h <= 'f') cp |= (h - 'a' + 10);
                        else if (h >= 'A' && h <= 'F') cp |= (h - 'A' + 10);
                        else return std::nullopt;
                    }
                    append_utf8(res, cp);
                    break;
                }
                default:
                    return std::nullopt; // invalid escape sequence
            }
        } else {
            // Control characters are forbidden in JSON strings
            if (static_cast<unsigned char>(c) < 0x20) return std::nullopt;
            res += c;
        }
    }
    return std::nullopt;
}

std::optional<JsonValue> parse_val(std::string_view s, size_t& pos, size_t depth);

std::optional<JsonArray> parse_array(std::string_view s, size_t& pos, size_t depth) {
    if (pos >= s.size() || s[pos] != '[') return std::nullopt;
    ++pos;
    JsonArray arr;
    skip_whitespace(s, pos);
    if (pos < s.size() && s[pos] == ']') {
        ++pos;
        return arr;
    }
    while (pos < s.size()) {
        auto val = parse_val(s, pos, depth + 1);
        if (!val) return std::nullopt;
        arr.push_back(std::move(*val));
        skip_whitespace(s, pos);
        if (pos >= s.size()) return std::nullopt;
        if (s[pos] == ']') {
            ++pos;
            return arr;
        }
        if (s[pos] != ',') return std::nullopt;
        ++pos;
        skip_whitespace(s, pos);
    }
    return std::nullopt;
}

std::optional<JsonObject> parse_object(std::string_view s, size_t& pos, size_t depth) {
    if (pos >= s.size() || s[pos] != '{') return std::nullopt;
    ++pos;
    JsonObject obj;
    skip_whitespace(s, pos);
    if (pos < s.size() && s[pos] == '}') {
        ++pos;
        return obj;
    }
    while (pos < s.size()) {
        skip_whitespace(s, pos);
        auto key = parse_string(s, pos);
        if (!key) return std::nullopt;
        skip_whitespace(s, pos);
        if (pos >= s.size() || s[pos] != ':') return std::nullopt;
        ++pos; // skip :
        skip_whitespace(s, pos);
        auto val = parse_val(s, pos, depth + 1);
        if (!val) return std::nullopt;
        obj[*key] = std::move(*val);
        skip_whitespace(s, pos);
        if (pos >= s.size()) return std::nullopt;
        if (s[pos] == '}') {
            ++pos;
            return obj;
        }
        if (s[pos] != ',') return std::nullopt;
        ++pos;
    }
    return std::nullopt;
}

std::optional<JsonValue> parse_val(std::string_view s, size_t& pos, size_t depth) {
    if (depth > JsonParser::MAX_RECURSION_DEPTH) return std::nullopt;

    skip_whitespace(s, pos);
    if (pos >= s.size()) return std::nullopt;

    char c = s[pos];
    if (c == '{') {
        auto obj = parse_object(s, pos, depth);
        if (!obj) return std::nullopt;
        return JsonValue{*obj};
    }
    if (c == '[') {
        auto arr = parse_array(s, pos, depth);
        if (!arr) return std::nullopt;
        return JsonValue{*arr};
    }
    if (c == '"') {
        auto str = parse_string(s, pos);
        if (!str) return std::nullopt;
        return JsonValue{*str};
    }
    if (s.substr(pos, 4) == "true") {
        pos += 4;
        return JsonValue{true};
    }
    if (s.substr(pos, 5) == "false") {
        pos += 5;
        return JsonValue{false};
    }
    if (s.substr(pos, 4) == "null") {
        pos += 4;
        return JsonValue{std::monostate{}};
    }
    // Strict RFC 8259 number parsing: [minus] int [frac] [exp]
    size_t start = pos;
    if (s[pos] == '-') ++pos;
    bool has_int_digits = false;
    while (pos < s.size() && std::isdigit(static_cast<unsigned char>(s[pos]))) {
        has_int_digits = true;
        ++pos;
    }
    if (!has_int_digits) return std::nullopt; // Leading integer digit required

    if (pos < s.size() && s[pos] == '.') {
        ++pos;
        bool has_frac_digits = false;
        while (pos < s.size() && std::isdigit(static_cast<unsigned char>(s[pos]))) {
            has_frac_digits = true;
            ++pos;
        }
        if (!has_frac_digits) return std::nullopt; // Digits required after '.'
    }

    if (pos < s.size() && (s[pos] == 'e' || s[pos] == 'E')) {
        ++pos;
        if (pos < s.size() && (s[pos] == '+' || s[pos] == '-')) ++pos;
        bool exp_digits = false;
        while (pos < s.size() && std::isdigit(static_cast<unsigned char>(s[pos]))) {
            exp_digits = true;
            ++pos;
        }
        if (!exp_digits) return std::nullopt;
    }

    std::string num_str(s.substr(start, pos - start));
    try {
        double val = std::stod(num_str);
        return JsonValue{val};
    } catch (...) {
        return std::nullopt;
    }
}

} // namespace

std::optional<JsonValue> JsonParser::parse(std::string_view input) {
    if (input.size() > MAX_INPUT_SIZE) {
        return std::nullopt;
    }
    size_t pos = 0;
    auto res = parse_val(input, pos, 0);
    skip_whitespace(input, pos);
    if (pos != input.size()) {
        return std::nullopt;
    }
    return res;
}

std::string JsonValue::serialize() const {
    if (is_null()) return "null";
    if (is_bool()) return std::get<bool>(data) ? "true" : "false";
    if (is_number()) {
        std::ostringstream ss;
        ss << std::setprecision(15) << std::get<double>(data);
        return ss.str();
    }
    if (is_string()) {
        std::string out = "\"";
        for (char c : std::get<std::string>(data)) {
            switch (c) {
                case '"':  out += "\\\""; break;
                case '\\': out += "\\\\"; break;
                case '\b': out += "\\b";  break;
                case '\f': out += "\\f";  break;
                case '\n': out += "\\n";  break;
                case '\t': out += "\\t";  break;
                case '\r': out += "\\r";  break;
                default:   out += c;      break;
            }
        }
        out += "\"";
        return out;
    }
    if (is_array()) {
        const auto& arr = std::get<JsonArray>(data);
        std::string out = "[";
        for (size_t i = 0; i < arr.size(); ++i) {
            if (i > 0) out += ",";
            out += arr[i].serialize();
        }
        out += "]";
        return out;
    }
    if (is_object()) {
        const auto& obj = std::get<JsonObject>(data);
        std::string out = "{";
        bool first = true;
        for (const auto& [k, v] : obj) {
            if (!first) out += ",";
            first = false;
            out += "\"" + k + "\":" + v.serialize();
        }
        out += "}";
        return out;
    }
    return "null";
}

} // namespace arcade
