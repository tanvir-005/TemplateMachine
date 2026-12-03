#include <vector>

struct SegmentTree {
    explicit SegmentTree(const std::vector<int>& values)
        : size(static_cast<int>(values.size())), tree(4 * size) {
        build(1, 0, size - 1, values);
    }

    void build(int node, int left, int right, const std::vector<int>& values) {
        if (left == right) {
            tree[node] = values[left];
            return;
        }
        const int middle = (left + right) / 2;
        build(node * 2, left, middle, values);
        build(node * 2 + 1, middle + 1, right, values);
        tree[node] = tree[node * 2] + tree[node * 2 + 1];
    }

    int size;
    std::vector<int> tree;
};
