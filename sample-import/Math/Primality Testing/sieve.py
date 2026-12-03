def sieve(limit):
    prime = [True] * (limit + 1)
    if limit >= 0:
        prime[0] = False
    if limit >= 1:
        prime[1] = False

    for value in range(2, int(limit**0.5) + 1):
        if prime[value]:
            for multiple in range(value * value, limit + 1, value):
                prime[multiple] = False

    return [value for value in range(2, limit + 1) if prime[value]]
