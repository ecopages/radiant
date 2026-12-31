/**
 * Returns the value cached under `key` in `cache`, creating it on a miss, and evicts the least recently used entry
 * beyond `maxEntries`.
 *
 * @remarks Template shape keys include tag and attribute names, so shapes built from data would grow an uncapped
 * cache without bound in a long-running server.
 *
 * A hit moves its entry only once the cache is more than half full. Lookups run for every row a view renders, and
 * reordering a `Map` costs several times the read, so a cache far from evicting keeps insertion order.
 */
export function getCachedByShape<Value>(
	cache: Map<string, Value>,
	key: string,
	maxEntries: number,
	create: () => Value,
): Value {
	const cached = cache.get(key);

	if (cached !== undefined || cache.has(key)) {
		if (cache.size > maxEntries / 2) {
			cache.delete(key);
			cache.set(key, cached as Value);
		}

		return cached as Value;
	}

	const value = create();
	cache.set(key, value);

	if (cache.size > maxEntries) {
		const oldest = cache.keys().next();
		if (!oldest.done) cache.delete(oldest.value);
	}

	return value;
}
