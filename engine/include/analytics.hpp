#ifndef ARCADE_ANALYTICS_HPP
#define ARCADE_ANALYTICS_HPP

#include <string>
#include <vector>

namespace arcade {

struct HistoryEntry {
    std::string game_id;
    std::string slug;
    std::string category_slug;
    int play_count{0};
    int best_score{0};
    int last_score{0};
    int played_seconds{0};
};

struct CatalogGame {
    std::string game_id;
    std::string slug;
    std::string category_slug;
};

struct RecommendationItem {
    std::string game_id;
    std::string slug;
    std::string category_slug;
    double score{0.0};
    std::string reason;
};

struct PlayerAnalyticsResult {
    int total_play_count{0};
    int unique_games_played{0};
    int total_played_seconds{0};
    double avg_duration_per_game{0.0};
    double avg_best_score{0.0};
    int max_best_score{0};
    int min_best_score{0};
    std::vector<int> sorted_best_scores;
    int target_score_rank{-1};
    std::string most_played_game_id;
    std::string top_scoring_game_id;
    std::string favorite_category_slug;
    std::string engagement_tier{"Pemula"};
};

// 1D Array Sorting & Searching (Real Implementations)
// binary_search_score returns the 0-based index in ascending-sorted sorted_asc, or -1 if not found.
void quick_sort_ints(std::vector<int>& arr, int low, int high);
int binary_search_score(const std::vector<int>& sorted_asc, int target);

// Recommendation Sorting (MergeSort, descending by score, tie-break by slug asc)
void merge_sort_recommendations(std::vector<RecommendationItem>& items, int left, int right);

// 2D Category Affinity Matrix Normalization (rows = categories, cols = [play_count, duration, favorites])
void normalize_category_matrix(std::vector<std::vector<double>>& matrix);

// Built-in Traditional C++ 1D, 2D, and 3D Array Analytics Helpers
// Category slots: 0=puzzle, 1=arcade, 2=runner, 3=classic, 4=other
// Score tiers:    0=low (<200), 1=mid (200..999), 2=high (>=1000)
// 3D metrics:     0=game_count, 1=total_played_seconds
constexpr int kCategorySlotCount = 5;
constexpr int kMetricColCount = 3;
constexpr int kScoreTierCount = 3;
constexpr int kTensorMetricCount = 2;

int category_slug_to_slot(const std::string& slug);
void populate_category_2d_array(
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs,
    int out_matrix[kCategorySlotCount][kMetricColCount]
);
void accumulate_performance_tensor_3d(
    const std::vector<HistoryEntry>& history,
    int out_tensor[kCategorySlotCount][kScoreTierCount][kTensorMetricCount],
    int out_tier_game_counts[kScoreTierCount]
);

// Core Engine Operations
PlayerAnalyticsResult compute_player_analytics(
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs,
    int target_score_lookup = -1
);

std::vector<RecommendationItem> compute_recommendations(
    const std::vector<CatalogGame>& catalog,
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs
);

} // namespace arcade

#endif
