#include <vector>

std::vector<std::vector<int>> pascal_triangle(int row_count) {
    std::vector<std::vector<int>> choose(row_count);
    for (int row = 0; row < row_count; ++row) {
        choose[row].assign(row + 1, 1);
        for (int column = 1; column < row; ++column) {
            choose[row][column] =
                choose[row - 1][column - 1] + choose[row - 1][column];
        }
    }
    return choose;
}
