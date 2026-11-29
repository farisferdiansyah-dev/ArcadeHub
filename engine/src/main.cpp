#include "engine.hpp"
#include <iostream>
#include <string>
#include <sstream>

int main(int argc, char* argv[]) {
    std::string input_json;

    for (int i = 1; i < argc; ++i) {
        std::string arg = argv[i];
        if (arg == "--input" && i + 1 < argc) {
            input_json = argv[++i];
        } else if (arg == "--help" || arg == "-h") {
            std::cout << "Usage: arcade_engine [--input '<json_string>']" << std::endl;
            return 0;
        } else if (arg == "--version" || arg == "-v") {
            std::cout << "arcade_engine version " << arcade::ComputationEngine::VERSION << std::endl;
            return 0;
        }
    }

    if (input_json.empty()) {
        std::ostringstream ss;
        ss << std::cin.rdbuf();
        input_json = ss.str();
    }

    if (input_json.empty()) {
        arcade::EngineResponse err;
        err.success = false;
        err.message = "No input JSON provided via --input or standard input";
        std::cout << err.to_json() << std::endl;
        return 1;
    }

    arcade::ComputationEngine engine;
    auto response = engine.process_raw(input_json);

    std::cout << response.to_json() << std::endl;

    return response.success ? 0 : 2;
}
