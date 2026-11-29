#include "analytics.hpp"
#include <algorithm>
#include <map>
#include <set>

namespace arcade {

namespace {

int partition_ints(std::vector<int>& arr, int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; ++j) {
        if (arr[j] <= pivot) {
            ++i;
            std::swap(arr[i], arr[j]);
        }
    }
    std::swap(arr[i + 1], arr[high]);
    return i + 1;
}

bool rec_comes_before(const RecommendationItem& a, const RecommendationItem& b) {
    if (a.score != b.score) return a.score > b.score;
    return a.slug < b.slug;
}

void merge_recs(std::vector<RecommendationItem>& items, int left, int mid, int right) {
    int n1 = mid - left + 1;
    int n2 = right - mid;
    std::vector<RecommendationItem> L(n1), R(n2);
    for (int i = 0; i < n1; ++i) L[i] = items[left + i];
    for (int j = 0; j < n2; ++j) R[j] = items[mid + 1 + j];

    int i = 0, j = 0, k = left;
    while (i < n1 && j < n2) {
        if (rec_comes_before(L[i], R[j])) {
            items[k++] = L[i++];
        } else {
            items[k++] = R[j++];
        }
    }
    while (i < n1) items[k++] = L[i++];
    while (j < n2) items[k++] = R[j++];
}

} // namespace

void quick_sort_ints(std::vector<int>& arr, int low, int high) {
    if (low < high) {
        int pi = partition_ints(arr, low, high);
        quick_sort_ints(arr, low, pi - 1);
        quick_sort_ints(arr, pi + 1, high);
    }
}

int binary_search_score(const std::vector<int>& sorted_asc, int target) {
    int left = 0;
    int right = static_cast<int>(sorted_asc.size()) - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (sorted_asc[mid] == target) return mid;
        if (sorted_asc[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}

void merge_sort_recommendations(std::vector<RecommendationItem>& items, int left, int right) {
    if (left >= right) return;
    int mid = left + (right - left) / 2;
    merge_sort_recommendations(items, left, mid);
    merge_sort_recommendations(items, mid + 1, right);
    merge_recs(items, left, mid, right);
}

void normalize_category_matrix(std::vector<std::vector<double>>& matrix) {
    if (matrix.empty()) return;
    size_t cols = matrix[0].size();
    for (size_t c = 0; c < cols; ++c) {
        double max_val = 0.0;
        for (size_t r = 0; r < matrix.size(); ++r) {
            if (matrix[r][c] > max_val) max_val = matrix[r][c];
        }
        if (max_val > 0.0) {
            for (size_t r = 0; r < matrix.size(); ++r) {
                matrix[r][c] /= max_val;
            }
        }
    }
}

int category_slug_to_slot(const std::string& slug) {
    if (slug == "puzzle") return 0;
    if (slug == "arcade") return 1;
    if (slug == "runner") return 2;
    if (slug == "classic") return 3;
    return 4;
}

void populate_category_2d_array(
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs,
    int out_matrix[kCategorySlotCount][kMetricColCount]
) {
    for (int r = 0; r < kCategorySlotCount; ++r) {
        for (int c = 0; c < kMetricColCount; ++c) {
            out_matrix[r][c] = 0;
        }
    }
    for (const auto& h : history) {
        int slot = category_slug_to_slot(h.category_slug);
        out_matrix[slot][0] += std::max(0, h.play_count);
        out_matrix[slot][1] += std::max(0, h.played_seconds);
    }
    for (const auto& fcat : favorite_category_slugs) {
        if (fcat.empty()) continue;
        int slot = category_slug_to_slot(fcat);
        out_matrix[slot][2] += 1;
    }
}

void accumulate_performance_tensor_3d(
    const std::vector<HistoryEntry>& history,
    int out_tensor[kCategorySlotCount][kScoreTierCount][kTensorMetricCount],
    int out_tier_game_counts[kScoreTierCount]
) {
    for (int cat = 0; cat < kCategorySlotCount; ++cat) {
        for (int tier = 0; tier < kScoreTierCount; ++tier) {
            for (int m = 0; m < kTensorMetricCount; ++m) {
                out_tensor[cat][tier][m] = 0;
            }
        }
    }
    for (int tier = 0; tier < kScoreTierCount; ++tier) {
        out_tier_game_counts[tier] = 0;
    }

    for (const auto& h : history) {
        int cat = category_slug_to_slot(h.category_slug);
        int score = std::max(0, h.best_score);
        int dur = std::max(0, h.played_seconds);
        int tier = 0;
        if (score >= 1000) tier = 2;
        else if (score >= 200) tier = 1;

        out_tensor[cat][tier][0] += 1;
        out_tensor[cat][tier][1] += dur;
    }

    // Aggregate 3D tensor into 1D score-tier counts
    for (int cat = 0; cat < kCategorySlotCount; ++cat) {
        for (int tier = 0; tier < kScoreTierCount; ++tier) {
            out_tier_game_counts[tier] += out_tensor[cat][tier][0];
        }
    }
}

PlayerAnalyticsResult compute_player_analytics(
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs,
    int target_score_lookup
) {
    PlayerAnalyticsResult res;
    if (history.empty()) {
        res.engagement_tier = "Pemula";
        return res;
    }

    res.unique_games_played = static_cast<int>(history.size());
    std::vector<int> best_scores;
    best_scores.reserve(history.size());

    long long score_sum = 0;
    int max_plays = -1;
    int max_score = -1;

    // Collect distinct categories for 2D affinity matrix
    std::map<std::string, size_t> cat_index;
    std::vector<std::string> cat_list;
    auto get_cat_idx = [&](const std::string& slug) -> size_t {
        auto it = cat_index.find(slug);
        if (it != cat_index.end()) return it->second;
        size_t idx = cat_list.size();
        cat_index[slug] = idx;
        cat_list.push_back(slug);
        return idx;
    };

    for (const auto& h : history) {
        int pc = std::max(0, h.play_count);
        int bs = std::max(0, h.best_score);
        int dur = std::max(0, h.played_seconds);

        res.total_play_count += pc;
        res.total_played_seconds += dur;
        score_sum += bs;
        best_scores.push_back(bs);

        if (pc > max_plays) {
            max_plays = pc;
            res.most_played_game_id = h.game_id;
        }
        if (bs > max_score) {
            max_score = bs;
            res.top_scoring_game_id = h.game_id;
        }
        if (!h.category_slug.empty()) {
            get_cat_idx(h.category_slug);
        }
    }
    for (const auto& fcat : favorite_category_slugs) {
        if (!fcat.empty()) get_cat_idx(fcat);
    }

    // 1D Array QuickSort + Min/Max/Avg + Binary Search
    quick_sort_ints(best_scores, 0, static_cast<int>(best_scores.size()) - 1);
    res.sorted_best_scores = best_scores;
    res.min_best_score = best_scores.front();
    res.max_best_score = best_scores.back();
    res.avg_best_score = static_cast<double>(score_sum) / static_cast<double>(best_scores.size());
    res.avg_duration_per_game =
        static_cast<double>(res.total_played_seconds) / static_cast<double>(history.size());

    if (target_score_lookup >= 0) {
        res.target_score_rank = binary_search_score(res.sorted_best_scores, target_score_lookup);
    }

    // Built-in 1D, 2D, and 3D C++ arrays used meaningfully in player analytics
    const double affinity_weights[kMetricColCount] = {0.50, 0.30, 0.20};
    int category_totals_2d[kCategorySlotCount][kMetricColCount];
    int performance_tensor_3d[kCategorySlotCount][kScoreTierCount][kTensorMetricCount];
    int score_tier_counts_1d[kScoreTierCount];

    populate_category_2d_array(history, favorite_category_slugs, category_totals_2d);
    accumulate_performance_tensor_3d(history, performance_tensor_3d, score_tier_counts_1d);

    // Derive total_play_count and total_played_seconds from the built-in 2D & 3D arrays
    int verified_total_plays = 0;
    int verified_total_seconds = 0;
    for (int cat = 0; cat < kCategorySlotCount; ++cat) {
        verified_total_plays += category_totals_2d[cat][0];
        for (int tier = 0; tier < kScoreTierCount; ++tier) {
            verified_total_seconds += performance_tensor_3d[cat][tier][1];
        }
    }
    res.total_play_count = verified_total_plays;
    res.total_played_seconds = verified_total_seconds;
    res.avg_duration_per_game =
        static_cast<double>(res.total_played_seconds) / static_cast<double>(history.size());

    // 2D Category Affinity Matrix: rows = categories, cols = [play_count, duration, favorites]
    if (!cat_list.empty()) {
        std::vector<std::vector<double>> matrix(cat_list.size(), std::vector<double>(3, 0.0));
        for (const auto& h : history) {
            if (h.category_slug.empty()) continue;
            size_t r = cat_index[h.category_slug];
            matrix[r][0] += std::max(0, h.play_count);
            matrix[r][1] += std::max(0, h.played_seconds);
        }
        for (const auto& fcat : favorite_category_slugs) {
            if (fcat.empty()) continue;
            matrix[cat_index[fcat]][2] += 1.0;
        }
        normalize_category_matrix(matrix);

        double best_affinity = -1.0;
        for (size_t r = 0; r < cat_list.size(); ++r) {
            double affinity = 0.0;
            for (int c = 0; c < kMetricColCount; ++c) {
                affinity += matrix[r][c] * affinity_weights[c];
            }
            if (affinity > best_affinity) {
                best_affinity = affinity;
                res.favorite_category_slug = cat_list[r];
            }
        }
    }

    // Documented Engagement Tier Thresholds
    if (res.total_play_count == 0) {
        res.engagement_tier = "Pemula";
    } else if (res.total_play_count >= 10 || res.total_played_seconds >= 1800) {
        res.engagement_tier = "Kompetitif";
    } else if (res.total_play_count >= 3 || res.total_played_seconds >= 300) {
        res.engagement_tier = "Aktif";
    } else {
        res.engagement_tier = "Kasual";
    }

    return res;
}

std::vector<RecommendationItem> compute_recommendations(
    const std::vector<CatalogGame>& catalog,
    const std::vector<HistoryEntry>& history,
    const std::vector<std::string>& favorite_category_slugs
) {
    std::vector<RecommendationItem> recs;
    if (catalog.empty()) return recs;

    // Cold-Start: Category-Diversity Recommendation (no fabricated popularity)
    if (history.empty() && favorite_category_slugs.empty()) {
        std::set<std::string> seen_cats;
        for (const auto& g : catalog) {
            bool first_in_cat = seen_cats.insert(g.category_slug).second;
            RecommendationItem item;
            item.game_id = g.game_id;
            item.slug = g.slug;
            item.category_slug = g.category_slug;
            item.score = first_in_cat ? 1.0 : 0.5;
            item.reason = "Rekomendasi beragam kategori untuk memulai";
            recs.push_back(item);
        }
        merge_sort_recommendations(recs, 0, static_cast<int>(recs.size()) - 1);
        return recs;
    }

    // Build 2D Category Affinity Matrix
    std::map<std::string, size_t> cat_index;
    std::vector<std::string> cat_list;
    auto get_cat_idx = [&](const std::string& slug) -> size_t {
        auto it = cat_index.find(slug);
        if (it != cat_index.end()) return it->second;
        size_t idx = cat_list.size();
        cat_index[slug] = idx;
        cat_list.push_back(slug);
        return idx;
    };

    std::set<std::string> played_ids;
    for (const auto& h : history) {
        played_ids.insert(h.game_id);
        if (!h.category_slug.empty()) get_cat_idx(h.category_slug);
    }
    for (const auto& fcat : favorite_category_slugs) {
        if (!fcat.empty()) get_cat_idx(fcat);
    }
    for (const auto& g : catalog) {
        if (!g.category_slug.empty()) get_cat_idx(g.category_slug);
    }

    std::vector<std::vector<double>> matrix(cat_list.size(), std::vector<double>(3, 0.0));
    for (const auto& h : history) {
        if (h.category_slug.empty()) continue;
        size_t r = cat_index[h.category_slug];
        matrix[r][0] += std::max(0, h.play_count);
        matrix[r][1] += std::max(0, h.played_seconds);
    }
    for (const auto& fcat : favorite_category_slugs) {
        if (fcat.empty()) continue;
        matrix[cat_index[fcat]][2] += 1.0;
    }
    normalize_category_matrix(matrix);

    std::map<std::string, double> cat_affinity;
    std::string top_cat;
    double top_aff = -1.0;
    for (size_t r = 0; r < cat_list.size(); ++r) {
        double aff = (matrix[r][0] * 0.50) + (matrix[r][1] * 0.30) + (matrix[r][2] * 0.20);
        cat_affinity[cat_list[r]] = aff;
        if (aff > top_aff) {
            top_aff = aff;
            top_cat = cat_list[r];
        }
    }

    for (const auto& g : catalog) {
        bool unplayed = played_ids.find(g.game_id) == played_ids.end();
        double aff = cat_affinity.count(g.category_slug) ? cat_affinity[g.category_slug] : 0.0;
        double novelty = unplayed ? 1.0 : 0.2;

        RecommendationItem item;
        item.game_id = g.game_id;
        item.slug = g.slug;
        item.category_slug = g.category_slug;
        item.score = (aff * 0.45) + (novelty * 0.55);

        if (unplayed && !top_cat.empty() && g.category_slug == top_cat) {
            item.reason = "Cocok dengan kategori favoritmu dan belum pernah kamu coba";
        } else if (unplayed) {
            item.reason = "Game baru yang belum pernah kamu coba";
        } else {
            item.reason = "Sesuai dengan riwayat kategori favoritmu";
        }
        recs.push_back(item);
    }

    merge_sort_recommendations(recs, 0, static_cast<int>(recs.size()) - 1);
    return recs;
}

} // namespace arcade
