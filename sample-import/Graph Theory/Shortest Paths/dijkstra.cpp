#include <limits>
#include <queue>
#include <utility>
#include <vector>

std::vector<int> dijkstra(
    const std::vector<std::vector<std::pair<int, int>>>& graph,
    int start
) {
    const int inf = std::numeric_limits<int>::max();
    std::vector<int> distance(graph.size(), inf);
    using Entry = std::pair<int, int>;
    std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> pending;

    distance[start] = 0;
    pending.push({0, start});
    while (!pending.empty()) {
        const auto [cost, node] = pending.top();
        pending.pop();
        if (cost != distance[node]) continue;
        for (const auto& [next, weight] : graph[node]) {
            if (cost + weight < distance[next]) {
                distance[next] = cost + weight;
                pending.push({distance[next], next});
            }
        }
    }
    return distance;
}
