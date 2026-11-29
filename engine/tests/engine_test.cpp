#include <gtest/gtest.h>
#include "engine.hpp"
#include "analytics.hpp"
#include "json.hpp"

TEST(JsonParserTest, ParsesSimpleObject) {
    auto parsed = arcade::JsonParser::parse("{\"task\":\"ping\"}");
    ASSERT_TRUE(parsed.has_value());
    EXPECT_TRUE(parsed->is_object());
    EXPECT_EQ((*parsed)["task"].as_string(), "ping");
}

TEST(JsonParserTest, HandlesEscapedCharactersAndUnicode) {
    auto parsed = arcade::JsonParser::parse("{\"escapes\":\"\\n\\t\\r\\\\\\\"\\b\\f\",\"unicode\":\"\\u0041\\u0042\"}");
    ASSERT_TRUE(parsed.has_value());
    EXPECT_EQ((*parsed)["escapes"].as_string(), "\n\t\r\\\"\b\f");
    EXPECT_EQ((*parsed)["unicode"].as_string(), "AB");
}

TEST(JsonParserTest, RejectsInvalidNumberFormats) {
    EXPECT_FALSE(arcade::JsonParser::parse("{\"n\": -}").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("{\"n\": 1e}").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("{\"n\": 1e+}").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("{\"n\": .5}").has_value());
}

TEST(JsonParserTest, HandlesNestedStructures) {
    auto parsed = arcade::JsonParser::parse("{\"a\":[1,2,{\"b\":[true,false,null]}]}");
    ASSERT_TRUE(parsed.has_value());
    EXPECT_TRUE((*parsed)["a"].is_array());
    EXPECT_TRUE((*parsed)["a"][2]["b"][0].is_bool());
    EXPECT_TRUE((*parsed)["a"][2]["b"][2].is_null());
}

TEST(JsonParserTest, PreventsStackOverflowViaRecursionLimit) {
    std::string deep;
    for (int i = 0; i < 70; ++i) deep += "{\"k\":";
    deep += "1";
    for (int i = 0; i < 70; ++i) deep += "}";
    auto parsed = arcade::JsonParser::parse(deep);
    EXPECT_FALSE(parsed.has_value());
}

TEST(JsonParserTest, HandlesInvalidSyntaxSafely) {
    EXPECT_FALSE(arcade::JsonParser::parse("{unquoted: 123}").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("{\"unclosed\": \"abc}").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("[1, 2,").has_value());
    EXPECT_FALSE(arcade::JsonParser::parse("").has_value());
}

TEST(EngineTest, HandlesPingTask) {
    arcade::ComputationEngine engine;
    auto res = engine.process_raw("{\"task\":\"ping\"}");
    EXPECT_TRUE(res.success);
    EXPECT_EQ(res.task, "ping");
    EXPECT_EQ(res.payload["status"].as_string(), "online");
}

TEST(EngineTest, HandlesRankingCalculation) {
    arcade::ComputationEngine engine;
    std::string input = "{\"task\":\"rank\",\"items\":[{\"id\":\"g1\",\"views\":100,\"plays\":50}]}";
    auto res = engine.process_raw(input);
    EXPECT_TRUE(res.success);
    EXPECT_EQ(res.task, "rank");
    EXPECT_EQ(res.payload["total_processed"].as_number(), 1.0);
}

TEST(EngineTest, HandlesUnknownTaskSafely) {
    arcade::ComputationEngine engine;
    auto res = engine.process_raw("{\"task\":\"unsupported_xyz\"}");
    EXPECT_FALSE(res.success);
}

// --- M3.4.1 C++20 Intelligence Engine Tests ---

TEST(AnalyticsAlgorithmTest, QuickSortAndBinarySearchWorkOn1DArray) {
    std::vector<int> scores = {2048, 0, 512, 512, 100000, 128};
    arcade::quick_sort_ints(scores, 0, static_cast<int>(scores.size()) - 1);
    std::vector<int> expected = {0, 128, 512, 512, 2048, 100000};
    EXPECT_EQ(scores, expected);

    EXPECT_EQ(arcade::binary_search_score(scores, 0), 0);
    EXPECT_EQ(arcade::binary_search_score(scores, 2048), 4);
    EXPECT_EQ(arcade::binary_search_score(scores, 100000), 5);
    EXPECT_EQ(arcade::binary_search_score(scores, 999), -1);
}

TEST(AnalyticsTest, HandlesEmptyHistoryGracefully) {
    auto res = arcade::compute_player_analytics({}, {}, 100);
    EXPECT_EQ(res.total_play_count, 0);
    EXPECT_EQ(res.unique_games_played, 0);
    EXPECT_EQ(res.engagement_tier, "Pemula");
    EXPECT_EQ(res.target_score_rank, -1);
}

TEST(AnalyticsTest, HandlesSingleAndMultipleAggregatedHistoryRows) {
    std::vector<arcade::HistoryEntry> history = {
        {"g1", "2048", "puzzle", 4, 2048, 512, 420},
        {"g2", "retro-snake", "classic", 2, 120, 120, 180},
        {"g3", "chromium-dino", "runner", 5, 0, 0, 150}
    };
    auto res = arcade::compute_player_analytics(history, {"puzzle"}, 2048);
    EXPECT_EQ(res.total_play_count, 11);
    EXPECT_EQ(res.unique_games_played, 3);
    EXPECT_EQ(res.total_played_seconds, 750);
    EXPECT_EQ(res.min_best_score, 0);
    EXPECT_EQ(res.max_best_score, 2048);
    EXPECT_EQ(res.most_played_game_id, "g3");
    EXPECT_EQ(res.top_scoring_game_id, "g1");
    EXPECT_EQ(res.favorite_category_slug, "puzzle");
    EXPECT_EQ(res.engagement_tier, "Kompetitif");
    EXPECT_EQ(res.target_score_rank, 2); // sorted [0, 120, 2048] -> index 2
}

TEST(RecommendationTest, ColdStartUsesCategoryDiversityWithoutFabricatedPopularity) {
    std::vector<arcade::CatalogGame> catalog = {
        {"g1", "2048", "puzzle"},
        {"g2", "canvas-breakout", "arcade"},
        {"g3", "chromium-dino", "runner"},
        {"g4", "retro-snake", "classic"}
    };
    auto recs = arcade::compute_recommendations(catalog, {}, {});
    ASSERT_EQ(recs.size(), 4u);
    EXPECT_EQ(recs[0].score, 1.0);
    EXPECT_EQ(recs[0].reason, "Rekomendasi beragam kategori untuk memulai");
}

TEST(RecommendationTest, PrioritizesUnplayedGamesAndFavoriteCategoryAffinity) {
    std::vector<arcade::CatalogGame> catalog = {
        {"g1", "2048", "puzzle"},
        {"g2", "canvas-breakout", "arcade"},
        {"g3", "chromium-dino", "runner"},
        {"g4", "retro-snake", "classic"}
    };
    std::vector<arcade::HistoryEntry> history = {
        {"g1", "2048", "puzzle", 6, 2048, 1024, 600}
    };
    auto recs = arcade::compute_recommendations(catalog, history, {"arcade"});
    ASSERT_EQ(recs.size(), 4u);
    // g2 (canvas-breakout) is unplayed AND in favorited category 'arcade' -> must rank #1!
    EXPECT_EQ(recs[0].slug, "canvas-breakout");
    EXPECT_GT(recs[0].score, recs[3].score);
}

TEST(EngineTest, ProcessesAnalyzeAndRecommendJsonTasks) {
    arcade::ComputationEngine engine;
    auto a_res = engine.process_raw(
        "{\"task\":\"analyze_player\",\"history\":[{\"game_id\":\"g1\",\"slug\":\"2048\",\"category_slug\":\"puzzle\",\"play_count\":3,\"best_score\":1024,\"last_score\":512,\"played_seconds\":360}],\"favorite_categories\":[\"puzzle\"],\"target_score\":1024}"
    );
    EXPECT_TRUE(a_res.success);
    EXPECT_EQ(a_res.payload["total_play_count"].as_number(), 3.0);
    EXPECT_EQ(a_res.payload["engagement_tier"].as_string(), "Aktif");
    EXPECT_EQ(a_res.payload["target_score_rank"].as_number(), 0.0);

    auto r_res = engine.process_raw(
        "{\"task\":\"recommend_games\",\"catalog\":[{\"game_id\":\"g1\",\"slug\":\"2048\",\"category_slug\":\"puzzle\"},{\"game_id\":\"g2\",\"slug\":\"retro-snake\",\"category_slug\":\"classic\"}],\"history\":[],\"favorite_categories\":[]}"
    );
    EXPECT_TRUE(r_res.success);
    EXPECT_EQ(r_res.payload["recommendations"].as_array().size(), 2u);
}

TEST(AnalyticsAlgorithmTest, BuiltIn1D2D3DArraysAccumulateAccurately) {
    std::vector<arcade::HistoryEntry> history = {
        {"g1", "2048", "puzzle", 4, 2048, 512, 420},
        {"g2", "canvas-breakout", "arcade", 2, 350, 120, 180},
        {"g3", "chromium-dino", "runner", 5, 90, 40, 150}
    };
    std::vector<std::string> favs = {"puzzle", "arcade"};

    int matrix_2d[arcade::kCategorySlotCount][arcade::kMetricColCount];
    arcade::populate_category_2d_array(history, favs, matrix_2d);
    EXPECT_EQ(matrix_2d[0][0], 4);   // puzzle play_count
    EXPECT_EQ(matrix_2d[0][1], 420); // puzzle played_seconds
    EXPECT_EQ(matrix_2d[0][2], 1);   // puzzle favorites
    EXPECT_EQ(matrix_2d[1][0], 2);   // arcade play_count
    EXPECT_EQ(matrix_2d[2][0], 5);   // runner play_count

    int tensor_3d[arcade::kCategorySlotCount][arcade::kScoreTierCount][arcade::kTensorMetricCount];
    int tier_counts_1d[arcade::kScoreTierCount];
    arcade::accumulate_performance_tensor_3d(history, tensor_3d, tier_counts_1d);

    EXPECT_EQ(tensor_3d[0][2][0], 1);   // puzzle, high tier (>=1000), game_count
    EXPECT_EQ(tensor_3d[0][2][1], 420); // puzzle, high tier, played_seconds
    EXPECT_EQ(tensor_3d[1][1][0], 1);   // arcade, mid tier (200..999), game_count
    EXPECT_EQ(tensor_3d[2][0][0], 1);   // runner, low tier (<200), game_count
    EXPECT_EQ(tier_counts_1d[0], 1);
    EXPECT_EQ(tier_counts_1d[1], 1);
    EXPECT_EQ(tier_counts_1d[2], 1);
}
