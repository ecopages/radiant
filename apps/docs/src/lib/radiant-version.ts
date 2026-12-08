import packageJson from '@ecopages/radiant/package.json' with { type: 'json' };

/**
 * @remarks
 * Read through the package specifier so the header chip follows each release. A relative path into
 * `packages/radiant` would make the build see a second copy of `@ecopages/radiant` beside the linked `dist`.
 */
export const radiantVersion: string = packageJson.version;
