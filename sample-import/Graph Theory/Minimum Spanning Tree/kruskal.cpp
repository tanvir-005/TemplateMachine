#include <algorithm>
#include <numeric>
#include <vector>

struct Edge {
    int from;
    int to;
    int weight;
};

int kruskal(int node_count, std::vector<Edge> edges) {
    std::sort(edges.begin(), edges.end(), [](const Edge& left, const Edge& right) {
        return left.weight < right.weight;
    });

    std::vector<int> parent(node_count);
    std::iota(parent.begin(), parent.end(), 0);
    auto find = [&](auto&& self, int node) -> int {
        return parent[node] == node ? node : parent[node] = self(self, parent[node]);
    };

    int total_weight = 0;
    for (const Edge& edge : edges) {
        const int from_root = find(find, edge.from);
        const int to_root = find(find, edge.to);
        if (from_root != to_root) {
            parent[from_root] = to_root;
            total_weight += edge.weight;
        }
    }
    return total_weight;
}
