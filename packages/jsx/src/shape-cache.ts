/**
 * Returns the value cached under `key` in `cache`, creating it on a miss, and keeps the entries in least recently
 * used order.
 *
 * @remarks Template shape keys include tag and attribute names, so shapes built from data would grow an uncapped
 * cache without bound in a long-running server; entries beyond `maxEntries` are evicted, oldest use first.
 */
export function getCachedByShape<Value>(
	cache: Map<string, Value>,
	key: string,
	maxEntries: number,
	create: () => Value,
): Value {
	const value = cache.has(key) ? (cache.get(key) as Value) : create();

	cache.delete(key);
	cache.set(key, value);

	if (cache.size > maxEntries) {
		const oldest = cache.keys().next();
		if (!oldest.done) cache.delete(oldest.value);
	}

	return value;
}
