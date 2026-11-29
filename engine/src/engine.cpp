#include "engine.hpp"
#include "analytics.hpp"
#include <algorithm>

namespace arcade {

namespace {

std::vector<HistoryEntry> parse_history_array(const JsonValue& arr_val) {
    std::vector<HistoryEntry> out;
    if (!arr_val.is_array()) return out;
    for (const auto& item : arr_val.as_array()) {
        if (!item.is_object()) continue;
        HistoryEntry h;
        h.game_id = item["game_id"].as_string();
        h.slug = item["slug"].as_string();
        h.category_slug = item["category_slug"].as_string();
        h.play_count = static_cast<int>(item["play_count"].as_number(0));
        h.best_score = static_cast<int>(item["best_score"].as_number(0));
        h.last_score = static_cast<int>(item["last_score"].as_number(0));
        h.played_seconds = static_cast<int>(item["played_seconds"].as_number(0));
        out.push_back(std::move(h));
    }
    return out;
}

std::vector<CatalogGame> parse_catalog_array(const JsonValue& arr_val) {
    std::vector<CatalogGame> out;
    if (!arr_val.is_array()) return out;
    for (const auto& item : arr_val.as_array()) {
        if (!item.is_object()) continue;
        CatalogGame g;
        g.game_id = item["game_id"].as_string();
        g.slug = item["slug"].as_string();
        g.category_slug = item["category_slug"].as_string();
        out.push_back(std::move(g));
    }
    return out;
}

std::vector<std::string> parse_string_array(const JsonValue& arr_val) {
    std::vector<std::string> out;
    if (!arr_val.is_array()) return out;
    for (const auto& item : arr_val.as_array()) {
        if (item.is_string()) out.push_back(item.as_string());
    }
    return out;
}

} // namespace

std::string EngineResponse::to_json() const {
    JsonObject root;
    root["status"] = JsonValue{success ? "ok" : "error"};
    root["task"] = JsonValue{task};
    root["engine_version"] = JsonValue{std::string(ComputationEngine::VERSION)};
    if (!message.empty()) {
        root["message"] = JsonValue{message};
    }
    if (!payload.empty()) {
        root["data"] = JsonValue{payload};
    }
    return JsonValue{root}.serialize();
}

EngineResponse ComputationEngine::process(const JsonValue& input) {
    EngineResponse res;
    if (!input.is_object()) {
        res.success = false;
        res.message = "Input root must be a JSON object";
        return res;
    }

    std::string task = input["task"].as_string();
    res.task = task.empty() ? "unknown" : task;

    if (task == "ping") {
        res.success = true;
        res.message = "ArcadeHub C++ Engine operational";
        res.payload["status"] = JsonValue{"online"};
        return res;
    }

    if (task == "rank") {
        res.success = true;
        res.message = "Ranking calculation complete";
        const auto& items = input["items"].as_array();
        JsonArray ranked;
        for (const auto& item : items) {
            std::string id = item["id"].as_string();
            double views = item["views"].as_number();
            double plays = item["plays"].as_number();
            double score = (plays * 2.5) + (views * 0.5);

            JsonObject scored_item;
            scored_item["id"] = JsonValue{id};
            scored_item["score"] = JsonValue{score};
            ranked.push_back(JsonValue{scored_item});
        }
        res.payload["ranked_items"] = JsonValue{ranked};
        res.payload["total_processed"] = JsonValue{static_cast<double>(ranked.size())};
        return res;
    }

    if (task == "analyze_player") {
        res.success = true;
        res.message = "Player analytics computed";
        auto history = parse_history_array(input["history"]);
        auto fav_cats = parse_string_array(input["favorite_categories"]);
        int target_score = input.contains("target_score")
            ? static_cast<int>(input["target_score"].as_number(-1))
            : -1;

        auto analytics = compute_player_analytics(history, fav_cats, target_score);
        res.payload["total_play_count"] = JsonValue{static_cast<double>(analytics.total_play_count)};
        res.payload["unique_games_played"] = JsonValue{static_cast<double>(analytics.unique_games_played)};
        res.payload["total_played_seconds"] = JsonValue{static_cast<double>(analytics.total_played_seconds)};
        res.payload["avg_duration_per_game"] = JsonValue{analytics.avg_duration_per_game};
        res.payload["avg_best_score"] = JsonValue{analytics.avg_best_score};
        res.payload["max_best_score"] = JsonValue{static_cast<double>(analytics.max_best_score)};
        res.payload["min_best_score"] = JsonValue{static_cast<double>(analytics.min_best_score)};
        res.payload["target_score_rank"] = JsonValue{static_cast<double>(analytics.target_score_rank)};
        res.payload["most_played_game_id"] = JsonValue{analytics.most_played_game_id};
        res.payload["top_scoring_game_id"] = JsonValue{analytics.top_scoring_game_id};
        res.payload["favorite_category_slug"] = JsonValue{analytics.favorite_category_slug};
        res.payload["engagement_tier"] = JsonValue{analytics.engagement_tier};

        JsonArray sorted_arr;
        for (int s : analytics.sorted_best_scores) {
            sorted_arr.push_back(JsonValue{static_cast<double>(s)});
        }
        res.payload["sorted_best_scores"] = JsonValue{sorted_arr};
        return res;
    }

    if (task == "recommend_games") {
        res.success = true;
        res.message = "Recommendations computed";
        auto catalog = parse_catalog_array(input["catalog"]);
        auto history = parse_history_array(input["history"]);
        auto fav_cats = parse_string_array(input["favorite_categories"]);

        auto recs = compute_recommendations(catalog, history, fav_cats);
        JsonArray rec_arr;
        for (const auto& r : recs) {
            JsonObject obj;
            obj["game_id"] = JsonValue{r.game_id};
            obj["slug"] = JsonValue{r.slug};
            obj["category_slug"] = JsonValue{r.category_slug};
            obj["score"] = JsonValue{r.score};
            obj["reason"] = JsonValue{r.reason};
            rec_arr.push_back(JsonValue{obj});
        }
        res.payload["recommendations"] = JsonValue{rec_arr};
        return res;
    }

    res.success = false;
    res.message = "Unrecognized engine task: " + task;
    return res;
}

EngineResponse ComputationEngine::process_raw(std::string_view raw_json) {
    auto parsed = JsonParser::parse(raw_json);
    if (!parsed) {
        EngineResponse res;
        res.success = false;
        res.message = "Malformed JSON syntax";
        return res;
    }
    return process(*parsed);
}

} // namespace arcade
